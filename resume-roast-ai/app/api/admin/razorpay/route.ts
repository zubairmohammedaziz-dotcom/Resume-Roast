import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../auth/[...nextauth]/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

type RazorpayItem = {
  amount?: number;
  amount_refunded?: number;
  currency?: string;
  status?: string;
  method?: string;
  created_at?: number;
  subscription_id?: string | null;
  id?: string;
};

function getIndiaDate(daysAgo = 0): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values: Record<string, string> = {};
  for (const part of parts) values[part.type] = part.value;
  const date = new Date(Date.UTC(
    Number(values.year), Number(values.month) - 1, Number(values.day) - daysAgo
  ));
  return date.toISOString().slice(0, 10);
}

function validDate(value: string): boolean {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function toUnix(value: string, end = false): number {
  return Math.floor(new Date(`${value}T${end ? "23:59:59" : "00:00:00"}+05:30`).getTime() / 1000);
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const allowedEmail = (process.env.FOUNDER_EMAIL || process.env.NEXT_PUBLIC_FOUNDER_EMAIL || "").trim().toLowerCase();
    const signedInEmail = (session?.user?.email || "").trim().toLowerCase();

    if (!signedInEmail || !allowedEmail || signedInEmail !== allowedEmail) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json({ success: false, error: "Razorpay API credentials are not configured." }, { status: 503 });
    }

    const params = new URL(request.url).searchParams;
    const range = params.get("range") || "today";
    let startDate: string;
    let endDate: string;
    switch (range) {
      case "today": startDate = getIndiaDate(); endDate = startDate; break;
      case "yesterday": startDate = getIndiaDate(1); endDate = startDate; break;
      case "7days": startDate = getIndiaDate(6); endDate = getIndiaDate(); break;
      case "30days": startDate = getIndiaDate(29); endDate = getIndiaDate(); break;
      case "custom":
        startDate = params.get("startDate") || "";
        endDate = params.get("endDate") || "";
        if (!validDate(startDate) || !validDate(endDate) || startDate > endDate) {
          return NextResponse.json({ success: false, error: "Invalid custom date range." }, { status: 400 });
        }
        if ((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000 > 364) {
          return NextResponse.json({ success: false, error: "Custom range cannot exceed 365 days." }, { status: 400 });
        }
        break;
      default:
        return NextResponse.json({ success: false, error: "Unsupported date range." }, { status: 400 });
    }

    const auth = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const headers = { Authorization: auth, Accept: "application/json" };
    const paymentUrl = new URL("https://api.razorpay.com/v1/payments");
    paymentUrl.searchParams.set("count", "100");
    paymentUrl.searchParams.set("from", String(toUnix(startDate)));
    paymentUrl.searchParams.set("to", String(toUnix(endDate, true)));

    const [paymentsResponse, subscriptionsResponse] = await Promise.all([
      fetch(paymentUrl, { headers, cache: "no-store" }),
      fetch("https://api.razorpay.com/v1/subscriptions?count=100", { headers, cache: "no-store" }),
    ]);

    if (!paymentsResponse.ok || !subscriptionsResponse.ok) {
      const failed = !paymentsResponse.ok ? paymentsResponse : subscriptionsResponse;
      const detail = await failed.text();
      console.error("Razorpay reporting API request failed:", failed.status, detail.slice(0, 500));
      return NextResponse.json(
        { success: false, error: `Razorpay reporting request failed (HTTP ${failed.status}). Check API permissions and credentials.` },
        { status: 502 }
      );
    }

    const [paymentData, subscriptionData] = await Promise.all([
      paymentsResponse.json(),
      subscriptionsResponse.json(),
    ]);
    const payments: RazorpayItem[] = Array.isArray(paymentData.items) ? paymentData.items : [];
    const subscriptions: Array<{ status?: string; plan_id?: string; current_end?: number; id?: string }> =
      Array.isArray(subscriptionData.items) ? subscriptionData.items : [];

    const captured = payments.filter((payment) => payment.status === "captured");
    const paidSubscriptionCount = new Set(captured.map((payment) => payment.subscription_id).filter((id): id is string => Boolean(id))).size;
    const failed = payments.filter((payment) => payment.status === "failed");
    const refunded = payments.filter((payment) => (payment.amount_refunded || 0) > 0);
    const amountCaptured = captured.reduce((sum, payment) => sum + (payment.amount || 0), 0);
    const amountRefunded = payments.reduce((sum, payment) => sum + (payment.amount_refunded || 0), 0);
    const activeSubscriptions = subscriptions.filter((subscription) => subscription.status === "active").length;

    return NextResponse.json({
      success: true,
      generatedAt: new Date().toISOString(),
      dateRange: { startDate, endDate, timezone: "Asia/Kolkata" },
      currency: "INR",
      payments: {
        capturedCount: captured.length,
        paidSubscriptionCount,
        capturedAmount: amountCaptured / 100,
        failedCount: failed.length,
        refundedCount: refunded.length,
        refundedAmount: amountRefunded / 100,
        recent: payments.slice(0, 8).map((payment) => ({
          id: payment.id || "",
          status: payment.status || "unknown",
          amount: (payment.amount || 0) / 100,
          refundedAmount: (payment.amount_refunded || 0) / 100,
          method: payment.method || "unknown",
          createdAt: payment.created_at || 0,
          subscriptionId: payment.subscription_id || null,
        })),
      },
      subscriptions: {
        activeCount: activeSubscriptions,
        totalReturned: subscriptions.length,
        estimatedMonthlyRecurringRevenue: activeSubscriptions * 199,
        note: "MRR is an estimate based on active subscriptions at the current ₹199 monthly price; it is not a confirmed settlement or bank payout.",
      },
      source: "Razorpay API",
      limited: payments.length === 100 || subscriptions.length === 100,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Founder Razorpay reporting API error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unable to retrieve Razorpay reporting." },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}
