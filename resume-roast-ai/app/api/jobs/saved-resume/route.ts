import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const headers = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers });
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const email = session?.user?.email?.trim().toLowerCase();

    if (!userId || !email) {
      return response(
        { code: "AUTH_REQUIRED", error: "Please sign in first." },
        401
      );
    }

    const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
    const isAdmin = Boolean(adminEmail) && email === adminEmail;

    if (!isAdmin) {
      const { data: subscriptions, error } = await supabaseAdmin
        .from("subscriptions")
        .select("plan, status, current_period_end")
        .eq("user_email", email)
        .order("created_at", { ascending: false })
        .limit(1);

      if (error) {
        console.error("Saved-resume subscription lookup failed:", error);
        return response(
          { error: "Unable to verify your subscription. Please try again." },
          500
        );
      }

      const subscription = subscriptions?.[0];
      const plan = String(subscription?.plan ?? "").trim().toLowerCase();
      const status = String(subscription?.status ?? "").trim().toLowerCase();
      const periodEnd = subscription?.current_period_end
        ? new Date(subscription.current_period_end).getTime()
        : null;

      const isPro =
        ["pro", "pro_monthly"].includes(plan) &&
        ["active", "authenticated"].includes(status) &&
        periodEnd !== null &&
        Number.isFinite(periodEnd) &&
        periodEnd > Date.now();

      if (!isPro) {
        return response(
          {
            code: "PRO_REQUIRED",
            error: "Automatic saved-resume matching requires an active Pro subscription.",
          },
          403
        );
      }
    }

    const { data: reports, error: reportError } = await supabaseAdmin
      .from("user_resume_reports")
      .select("id, resume_name, report, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (reportError) {
      console.error("Saved-resume lookup failed:", reportError);
      return response({ error: "Unable to load your saved resume." }, 500);
    }

    const latest = reports?.[0];

    if (!latest?.report) {
      return response(
        { code: "NO_SAVED_RESUME", error: "No saved resume analysis was found." },
        404
      );
    }

    return response({
      savedReport: {
        id: latest.id,
        resumeName: latest.resume_name,
        report: latest.report,
        createdAt: latest.created_at,
      },
    });
  } catch (error) {
    console.error("Saved-resume endpoint failed:", error);
    return response({ error: "Unable to load your saved resume." }, 500);
  }
}
