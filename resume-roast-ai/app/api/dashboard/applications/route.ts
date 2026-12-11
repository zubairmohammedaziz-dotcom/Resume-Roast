import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const statuses = [
  "started",
  "applied",
  "assessment",
  "interview",
  "offered",
  "rejected",
  "withdrawn",
] as const;

type ApplicationStatus = (typeof statuses)[number];

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

async function getUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id || null;
}

export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const { data, error } = await supabaseAdmin
      .from("user_applications")
      .select("*")
      .eq("user_id", userId)
      .order("applied_at", { ascending: false });

    if (error) throw error;
    return response({ applications: data || [] });
  } catch (error) {
    console.error("Applications GET failed:", error);
    return response({ error: "Unable to load applications." }, 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const body = await request.json();

    if (
      !body?.job ||
      typeof body.job !== "object" ||
      typeof body.job.company !== "string" ||
      typeof body.job.role !== "string"
    ) {
      return response({ error: "A valid company and role are required." }, 400);
    }

    const status: ApplicationStatus = statuses.includes(body.status)
      ? body.status
      : "applied";

    const { data: existingApplications, error: lookupError } = await supabaseAdmin
      .from("user_applications")
      .select("id, job_data, status, applied_at")
      .eq("user_id", userId);

    if (lookupError) throw lookupError;

    const incomingJob = body.job as Record<string, unknown>;
    const incomingUrl =
      typeof incomingJob.url === "string" ? incomingJob.url.trim().toLowerCase() : "";
    const incomingCompany =
      typeof incomingJob.company === "string" ? incomingJob.company.trim().toLowerCase() : "";
    const incomingRole =
      typeof incomingJob.role === "string" ? incomingJob.role.trim().toLowerCase() : "";

    const duplicate = (existingApplications || []).find((item) => {
      const existingJob = item.job_data as Record<string, unknown>;
      const existingUrl =
        typeof existingJob.url === "string" ? existingJob.url.trim().toLowerCase() : "";
      const existingCompany =
        typeof existingJob.company === "string" ? existingJob.company.trim().toLowerCase() : "";
      const existingRole =
        typeof existingJob.role === "string" ? existingJob.role.trim().toLowerCase() : "";

      return (
        (incomingUrl && existingUrl === incomingUrl) ||
        (incomingCompany === existingCompany && incomingRole === existingRole)
      );
    });

    if (duplicate) {
      if (status === "applied" && duplicate.status === "started") {
        const { data: updated, error: updateError } = await supabaseAdmin
          .from("user_applications")
          .update({
            status: "applied",
            applied_at:
              typeof body.appliedAt === "string"
                ? body.appliedAt
                : new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId)
          .eq("id", duplicate.id)
          .select("*")
          .single();

        if (updateError) throw updateError;
        return response({ application: updated, duplicate: true, updated: true });
      }

      return response({ application: duplicate, duplicate: true });
    }

    const { data, error } = await supabaseAdmin
      .from("user_applications")
      .insert({
        user_id: userId,
        job_data: body.job,
        status,
        applied_at:
          typeof body.appliedAt === "string"
            ? body.appliedAt
            : new Date().toISOString(),
        interview_at:
          typeof body.interviewAt === "string" && body.interviewAt
            ? body.interviewAt
            : null,
        notes: typeof body.notes === "string" ? body.notes.slice(0, 5000) : "",
      })
      .select("*")
      .single();

    if (error) throw error;
    return response({ application: data }, 201);
  } catch (error) {
    console.error("Applications POST failed:", error);
    return response({ error: "Unable to create application." }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const body = await request.json();
    if (typeof body?.id !== "string" || !body.id) {
      return response({ error: "Application ID is required." }, 400);
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (statuses.includes(body.status)) updates.status = body.status;
    if (typeof body.notes === "string") updates.notes = body.notes.slice(0, 5000);
    if (typeof body.interviewAt === "string") {
      updates.interview_at = body.interviewAt || null;
    }
    if (typeof body.appliedAt === "string") updates.applied_at = body.appliedAt;

    const { data, error } = await supabaseAdmin
      .from("user_applications")
      .update(updates)
      .eq("user_id", userId)
      .eq("id", body.id)
      .select("*")
      .single();

    if (error) throw error;
    return response({ application: data });
  } catch (error) {
    console.error("Applications PATCH failed:", error);
    return response({ error: "Unable to update application." }, 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) return response({ error: "Not authenticated." }, 401);

    const body = await request.json();
    if (typeof body?.id !== "string" || !body.id) {
      return response({ error: "Application ID is required." }, 400);
    }

    const { error } = await supabaseAdmin
      .from("user_applications")
      .delete()
      .eq("user_id", userId)
      .eq("id", body.id);

    if (error) throw error;
    return response({ success: true });
  } catch (error) {
    console.error("Applications DELETE failed:", error);
    return response({ error: "Unable to delete application." }, 500);
  }
}
