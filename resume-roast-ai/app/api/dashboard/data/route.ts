import { createHash } from "crypto";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store, max-age=0" };

async function getUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id || null;
}

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers });
}

function getJobKey(job: Record<string, unknown>) {
  const url = typeof job.url === "string" ? job.url.trim() : "";
  const fallback = [
    String(job.company || "company").trim().toLowerCase(),
    String(job.role || "role").trim().toLowerCase(),
    String(job.location || "location").trim().toLowerCase(),
  ].join("-");

  return createHash("sha256")
    .update(url || fallback)
    .digest("hex");
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const [reports, jobs] = await Promise.all([
      supabaseAdmin
        .from("user_resume_reports")
        .select("id, resume_name, report, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabaseAdmin
        .from("user_saved_jobs")
        .select("job_data")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);

    if (reports.error || jobs.error) {
      console.error("Dashboard load failed:", reports.error || jobs.error);
      return response({ error: "Unable to load dashboard data." }, 500);
    }

    return response({
      reports: (reports.data || []).map((row) => ({
        id: row.id,
        resumeName: row.resume_name,
        report: row.report,
        createdAt: row.created_at,
      })),
      savedJobs: (jobs.data || []).map((row) => row.job_data),
    });
  } catch (error) {
    console.error("Dashboard GET failed:", error);
    return response({ error: "Unable to load dashboard data." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const body = await request.json();

    if (body?.type === "report") {
      const { id, resumeName, report, createdAt } = body;

      if (
        typeof id !== "string" ||
        !id ||
        typeof resumeName !== "string" ||
        !report ||
        typeof report !== "object" ||
        Array.isArray(report)
      ) {
        return response({ error: "Invalid resume report." }, 400);
      }

      const { error } = await supabaseAdmin
        .from("user_resume_reports")
        .upsert(
          {
            id,
            user_id: userId,
            resume_name: resumeName.slice(0, 255),
            report,
            created_at:
              typeof createdAt === "string"
                ? createdAt
                : new Date().toISOString(),
          },
          { onConflict: "user_id,id" }
        );

      if (error) {
        console.error("Report save failed:", error);
        return response({ error: "Unable to save resume report." }, 500);
      }

      return response({ success: true, id });
    }

    if (body?.type === "job") {
      const job = body.job;

      if (
        !job ||
        typeof job !== "object" ||
        typeof job.company !== "string" ||
        typeof job.role !== "string" ||
        (job.url !== undefined && typeof job.url !== "string")
      ) {
        return response({ error: "Invalid saved job." }, 400);
      }

      const { error } = await supabaseAdmin
        .from("user_saved_jobs")
        .upsert(
          {
            user_id: userId,
            job_key: getJobKey(job),
            job_data: job,
          },
          { onConflict: "user_id,job_key" }
        );

      if (error) {
        console.error("Job save failed:", error);
        return response({ error: "Unable to save job." }, 500);
      }

      return response({ success: true });
    }

    return response({ error: "Unsupported item type." }, 400);
  } catch (error) {
    console.error("Dashboard POST failed:", error);
    return response({ error: "Unable to save dashboard data." }, 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const body = await request.json();

    if (body?.type === "report" && typeof body.id === "string") {
      const { error } = await supabaseAdmin
        .from("user_resume_reports")
        .delete()
        .eq("user_id", userId)
        .eq("id", body.id);

      if (error) throw error;
      return response({ success: true });
    }

    if (body?.type === "job" && body.job && typeof body.job === "object") {
      const { error } = await supabaseAdmin
        .from("user_saved_jobs")
        .delete()
        .eq("user_id", userId)
        .eq("job_key", getJobKey(body.job));

      if (error) throw error;
      return response({ success: true });
    }

    return response({ error: "Invalid delete request." }, 400);
  } catch (error) {
    console.error("Dashboard DELETE failed:", error);
    return response({ error: "Unable to delete dashboard item." }, 500);
  }
}
