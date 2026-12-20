import crypto from "crypto";
import { NextResponse } from "next/server";
import Razorpay from "razorpay";

import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const noCacheHeaders = {
  "Cache-Control":
    "no-store, no-cache, must-revalidate, max-age=0",
};

type RazorpayNotes = {
  userId?: string;
  user_id?: string;
  email?: string;
  userEmail?: string;
  plan?: string;
};

type PaymentEntity = {
  id?: string;
  status?: string;
  method?: string | null;
  subscription_id?: string | null;
  customer_id?: string | null;
  email?: string | null;
  contact?: string | null;
  notes?: RazorpayNotes;
};

type SubscriptionEntity = {
  id?: string;
  status?: string;
  customer_id?: string | null;
  plan_id?: string | null;
  current_start?: number | null;
  current_end?: number | null;
  ended_at?: number | null;
  notes?: RazorpayNotes;
};

type WebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: PaymentEntity;
    };
    subscription?: {
      entity?: SubscriptionEntity;
    };
  };
};

function verifyWebhookSignature({
  rawBody,
  signature,
  secret,
}: {
  rawBody: string;
  signature: string;
  secret: string;
}) {
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(
    expectedSignature,
    "utf8"
  );

  const receivedBuffer = Buffer.from(
    signature,
    "utf8"
  );

  return (
    expectedBuffer.length ===
      receivedBuffer.length &&
    crypto.timingSafeEqual(
      expectedBuffer,
      receivedBuffer
    )
  );
}

function normaliseEmail(
  value: string | null | undefined
) {
  return value?.trim().toLowerCase() || "";
}

function timestampToIso(
  timestamp: number | null | undefined
) {
  if (!timestamp) {
    return null;
  }

  return new Date(
    timestamp * 1000
  ).toISOString();
}

async function fetchSubscription(
  subscriptionId: string
): Promise<SubscriptionEntity> {
  const keyId =
    process.env.RAZORPAY_KEY_ID;

  const keySecret =
    process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay API credentials are missing.");
  }

  const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  try {
    const subscription =
      await razorpay.subscriptions.fetch(
        subscriptionId
      );

    return subscription as unknown as SubscriptionEntity;
  } catch (error) {
    console.error("Unable to fetch Razorpay subscription:", error);
    throw new Error("Unable to fetch the latest Razorpay subscription state.");
  }
}

function getSubscriptionStatus(
  razorpayStatus: string | undefined,
  currentPeriodEnd: string | null
): "active" | "inactive" {
  const status = razorpayStatus?.trim().toLowerCase();

  return (
    (status === "active" || status === "authenticated") &&
    currentPeriodEnd !== null &&
    new Date(currentPeriodEnd).getTime() > Date.now()
  ) ? "active" : "inactive";
}

export async function POST(request: Request) {
  try {
    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error(
        "RAZORPAY_WEBHOOK_SECRET is missing."
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Webhook configuration is incomplete.",
        },
        {
          status: 500,
          headers: noCacheHeaders,
        }
      );
    }

    /*
      Razorpay requires signature verification
      against the original raw request body.
      Do not call request.json() before verification.
    */
    const rawBody = await request.text();

    const signature =
      request.headers.get(
        "x-razorpay-signature"
      ) || "";

    if (!signature) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Webhook signature is missing.",
        },
        {
          status: 400,
          headers: noCacheHeaders,
        }
      );
    }

    const validSignature =
      verifyWebhookSignature({
        rawBody,
        signature,
        secret: webhookSecret,
      });

    if (!validSignature) {
      console.error(
        "Invalid Razorpay webhook signature."
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid webhook signature.",
        },
        {
          status: 401,
          headers: noCacheHeaders,
        }
      );
    }

    let webhook: WebhookPayload;

    try {
      webhook = JSON.parse(
        rawBody
      ) as WebhookPayload;
    } catch {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid webhook payload.",
        },
        {
          status: 400,
          headers: noCacheHeaders,
        }
      );
    }

    const eventName =
      webhook.event || "";

    const supportedEvents = [
      "payment.captured",
      "subscription.authenticated",
      "subscription.activated",
      "subscription.charged",
      "subscription.cancelled",
      "subscription.completed",
      "subscription.halted",
      "subscription.paused",
      "subscription.resumed",
    ];

    if (
      !supportedEvents.includes(eventName)
    ) {
      return NextResponse.json(
        {
          success: true,
          ignored: true,
          event: eventName,
        },
        {
          status: 200,
          headers: noCacheHeaders,
        }
      );
    }

    const payment =
      webhook.payload?.payment?.entity;

    let subscription =
      webhook.payload?.subscription?.entity ||
      null;

    const subscriptionId =
      subscription?.id ||
      payment?.subscription_id ||
      "";

    /*
      payment.captured may not contain the full
      subscription entity. Fetch it from Razorpay
      so we can access the notes added during
      create-subscription.
    */
    if (subscriptionId) {
      // Always use Razorpay's latest state, not a potentially delayed webhook snapshot.
      subscription = await fetchSubscription(subscriptionId);
    } else {
      return NextResponse.json(
        { success: false, error: "Webhook has no subscription ID." },
        { status: 500, headers: noCacheHeaders }
      );
    }

    const subscriptionNotes =
      subscription?.notes || {};

    const paymentNotes =
      payment?.notes || {};

    const userId =
      subscriptionNotes.userId?.trim() ||
      subscriptionNotes.user_id?.trim() ||
      paymentNotes.userId?.trim() ||
      paymentNotes.user_id?.trim() ||
      "";

    /*
      App-created subscriptions identify the user
      through notes. Razorpay Dashboard-created test
      links may not contain notes, so payment.email is
      used as a safe fallback.
    */
    const userEmail =
      normaliseEmail(
        subscriptionNotes.email ||
          subscriptionNotes.userEmail ||
          paymentNotes.email ||
          paymentNotes.userEmail ||
          payment?.email
      );

    if (!userId && !userEmail) {
      console.error(
        "Webhook could not identify the OffernHire user.",
        {
          eventName,
          paymentId: payment?.id,
          subscriptionId,
          paymentEmail:
            payment?.email || null,
          subscriptionNotes,
          paymentNotes,
        }
      );

      /*
        Return 500 so Razorpay retries the event.
        Do not acknowledge it as successful when
        the user could not be identified.
      */
      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to identify the subscription user.",
        },
        {
          status: 500,
          headers: noCacheHeaders,
        }
      );
    }

    const razorpayCurrentEnd =
      timestampToIso(subscription?.current_end);

    const currentPeriodEnd =
      razorpayCurrentEnd ||
      timestampToIso(subscription?.ended_at);

    const status = getSubscriptionStatus(
      subscription?.status,
      razorpayCurrentEnd
    );

    if (!currentPeriodEnd) {
      console.error("Razorpay subscription has no reliable expiry date.", {
        eventName,
        subscriptionId,
        razorpayStatus: subscription?.status,
      });

      return NextResponse.json(
        {
          success: false,
          error: "Subscription expiry date is unavailable.",
        },
        {
          status: 500,
          headers: noCacheHeaders,
        }
      );
    }

    let resolvedUserId = userId;

    const subscriptionRecord = {
      user_id: resolvedUserId,
      user_email: userEmail,
      plan: "pro_monthly",
      status,
      current_period_end:
        currentPeriodEnd,
      cancel_at_period_end: false,
      razorpay_customer_id:
        subscription?.customer_id ||
        payment?.customer_id ||
        null,
      razorpay_subscription_id:
        subscriptionId || null,
      razorpay_plan_id:
        subscription?.plan_id ||
        null,
      payment_method:
        payment?.method || null,
      updated_at:
        new Date().toISOString(),
    };

    /*
      Find an existing subscription using the
      Razorpay subscription ID, OffernHire user ID,
      or email. This also makes webhook retries
      idempotent.
    */
    let existingSubscriptionId:
      | string
      | null = null;

    if (subscriptionId) {
      const {
        data,
        error,
      } = await supabaseAdmin
        .from("subscriptions")
        .select("id, user_id")
        .eq(
          "razorpay_subscription_id",
          subscriptionId
        )
        .limit(1);

      if (error) {
        console.error("Subscription ID lookup failed:", error);
        return NextResponse.json(
          { success: false, error: "Subscription lookup failed." },
          { status: 500, headers: noCacheHeaders }
        );
      }

      existingSubscriptionId = data?.[0]?.id || null;
      resolvedUserId = data?.[0]?.user_id || resolvedUserId;
    }

    if (
      !existingSubscriptionId &&
      userId
    ) {
      const {
        data,
        error,
      } = await supabaseAdmin
        .from("subscriptions")
        .select("id")
        .eq("user_id", userId)
        .limit(1);

      if (error) {
        console.error("User ID subscription lookup failed:", error);
        return NextResponse.json(
          { success: false, error: "User subscription lookup failed." },
          { status: 500, headers: noCacheHeaders }
        );
      }

      existingSubscriptionId =
        data?.[0]?.id || null;
    }

    if (
      !existingSubscriptionId &&
      userEmail
    ) {
      const {
        data,
        error,
      } = await supabaseAdmin
        .from("subscriptions")
        .select("id, user_id")
        .eq("user_email", userEmail)
        .limit(1);

      if (error) {
        console.error("Email subscription lookup failed:", error);
        return NextResponse.json(
          { success: false, error: "Email subscription lookup failed." },
          { status: 500, headers: noCacheHeaders }
        );
      }

      existingSubscriptionId = data?.[0]?.id || null;
      resolvedUserId = data?.[0]?.user_id || "";

      if (!resolvedUserId) {
        return NextResponse.json(
          { success: false, error: "Unable to resolve the OffernHire user ID." },
          { status: 500, headers: noCacheHeaders }
        );
      }

      subscriptionRecord.user_id = resolvedUserId;
    }

    if (!resolvedUserId) {
      return NextResponse.json(
        { success: false, error: "Unable to resolve the OffernHire user ID." },
        { status: 500, headers: noCacheHeaders }
      );
    }

    subscriptionRecord.user_id = resolvedUserId;

    let databaseError = null;

    if (existingSubscriptionId) {
      const { error } =
        await supabaseAdmin
          .from("subscriptions")
          .update(subscriptionRecord)
          .eq(
            "id",
            existingSubscriptionId
          );

      databaseError = error;
    } else {
      const { error } =
        await supabaseAdmin
          .from("subscriptions")
          .insert(subscriptionRecord);

      databaseError = error;
    }

    if (databaseError) {
      console.error(
        "Webhook subscription save failed:",
        {
          eventName,
          userId,
          userEmail,
          subscriptionId,
          databaseError,
        }
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Unable to save the subscription.",
        },
        {
          status: 500,
          headers: noCacheHeaders,
        }
      );
    }

    console.log(
      "Razorpay webhook processed:",
      {
        eventName,
        userId,
        userEmail,
        subscriptionId,
        paymentId: payment?.id,
        status,
      }
    );

    return NextResponse.json(
      {
        success: true,
        event: eventName,
        status,
      },
      {
        status: 200,
        headers: noCacheHeaders,
      }
    );
  } catch (error) {
    console.error(
      "Razorpay webhook error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to process the webhook.",
      },
      {
        status: 500,
        headers: noCacheHeaders,
      }
    );
  }
}