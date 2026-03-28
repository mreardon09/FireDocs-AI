import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

// Test endpoint to verify route is working
export async function GET() {
  console.log("🧪 Webhook endpoint test accessed");
  return NextResponse.json({ status: "Webhook endpoint is working" });
}

export async function POST(request: NextRequest) {
  console.log("🔔 Stripe webhook received");
  const body = await request.text();
  console.log("📝 Webhook body:", body);
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");
  console.log(
    "📝 Webhook body length:",
    body.length,
    "signature present:",
    !!signature
  );
  console.log("📝 Webhook headers:", Object.fromEntries(headersList));

  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  console.log(
    "🔄 Supabase client created with URL:",
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );

  try {
    console.log("🎯 Processing webhook event:", event.type, "ID:", event.id);
    console.log("📝 Event data:", JSON.stringify(event.data, null, 2));
    switch (event.type) {
      case "customer.subscription.created": {
        const subscription = event.data.object as Stripe.Subscription;
        console.log(
          "✅ Processing subscription.created for customer:",
          subscription.customer
        );
        await handleSubscriptionCreated(supabase, subscription);
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(supabase, subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(supabase, subscription);
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(supabase, invoice);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(supabase, invoice);
        break;
      }

      case "invoice.paid": {
        // Handle invoice.paid event (same as payment_succeeded)
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(supabase, invoice);
        break;
      }

      case "customer.created": {
        const customer = event.data.object as Stripe.Customer;
        await handleCustomerCreated(supabase, customer);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

async function handleSubscriptionCreated(
  supabase: any,
  subscription: Stripe.Subscription
) {
  console.log(
    "🔄 handleSubscriptionCreated: Starting for subscription:",
    subscription.id
  );
  console.log(
    "🔄 handleSubscriptionCreated: Subscription data:",
    JSON.stringify(subscription, null, 2)
  );

  const customerId = subscription.customer as string;
  console.log("🔄 handleSubscriptionCreated: Fetching customer:", customerId);

  const customer = await stripe.customers.retrieve(customerId);

  if (customer.deleted) {
    console.error("❌ handleSubscriptionCreated: Customer was deleted");
    return;
  }

  // Find user by email (assuming email is stored in customer metadata or email field)
  const userEmail = customer.email || customer.metadata?.user_email;
  console.log("🔄 handleSubscriptionCreated: Customer email:", userEmail);

  if (!userEmail) {
    console.error(
      "❌ handleSubscriptionCreated: No email found for customer:",
      customerId
    );
    return;
  }

  // Get user from Supabase auth by email
  console.log("🔄 handleSubscriptionCreated: Fetching Supabase users");
  const { data: authUsers, error: userError } =
    await supabase.auth.admin.listUsers();

  if (userError) {
    console.error(
      "❌ handleSubscriptionCreated: Error fetching users:",
      userError
    );
    return;
  }

  const user = authUsers.users.find((u: any) => u.email === userEmail);
  console.log(
    "🔄 handleSubscriptionCreated: Found user:",
    user ? user.id : "NOT FOUND"
  );

  if (!user) {
    console.error(
      "❌ handleSubscriptionCreated: User not found in Supabase:",
      userEmail
    );
    return;
  }

  // Determine plan type from Stripe price ID
  const priceId = subscription.items.data[0]?.price.id;
  const planType = getPlanTypeFromPriceId(priceId);
  console.log(
    "🔄 handleSubscriptionCreated: Price ID:",
    priceId,
    "→ Plan type:",
    planType
  );

  // Create or update subscription record
  console.log(
    "Creating subscription for user:",
    user.id,
    "with plan:",
    planType
  );
  const { data, error } = await supabase
    .from("subscriptions")
    .upsert({
      user_id: user.id,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      status: subscription.status,
      plan_type: planType,
      current_period_start: (subscription as any).current_period_start
        ? new Date(
            (subscription as any).current_period_start * 1000
          ).toISOString()
        : null,
      current_period_end: (subscription as any).current_period_end
        ? new Date(
            (subscription as any).current_period_end * 1000
          ).toISOString()
        : null,
      updated_at: new Date().toISOString(),
    })
    .select();

  if (error) {
    console.error("❌ Error creating subscription:", error);
    console.error("❌ Supabase client config:", {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    });
  } else {
    console.log("✅ Successfully created subscription:", data);
  }
}

async function handleSubscriptionUpdated(
  supabase: any,
  subscription: Stripe.Subscription
) {
  const planType = getPlanTypeFromPriceId(subscription.items.data[0]?.price.id);

  const { error } = await supabase
    .from("subscriptions")
    .update({
      status: subscription.status,
      plan_type: planType,
      current_period_start: (subscription as any).current_period_start
        ? new Date(
            (subscription as any).current_period_start * 1000
          ).toISOString()
        : null,
      current_period_end: (subscription as any).current_period_end
        ? new Date(
            (subscription as any).current_period_end * 1000
          ).toISOString()
        : null,
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id);

  if (error) {
    console.error("Error updating subscription:", error);
  }
}

async function handleSubscriptionDeleted(
  supabase: any,
  subscription: Stripe.Subscription
) {
  const { error } = await supabase
    .from("subscriptions")
    .update({
      status: "cancelled",
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_subscription_id", subscription.id);

  if (error) {
    console.error("Error cancelling subscription:", error);
  }
}

async function handlePaymentSucceeded(supabase: any, invoice: Stripe.Invoice) {
  console.log("Processing payment succeeded for invoice:", invoice.id);

  // @ts-ignore - Stripe types can be inconsistent
  const subscriptionId = invoice.subscription;

  if (subscriptionId) {
    console.log("Updating subscription status to active for:", subscriptionId);

    // Get the subscription to determine the plan type
    const subscription = await stripe.subscriptions.retrieve(
      subscriptionId as string
    );
    const planType = getPlanTypeFromPriceId(
      subscription.items.data[0]?.price.id
    );

    const { data, error } = await supabase
      .from("subscriptions")
      .update({
        status: "active",
        plan_type: planType, // Ensure plan type is also updated
        current_period_start: (subscription as any).current_period_start
          ? new Date(
              (subscription as any).current_period_start * 1000
            ).toISOString()
          : null,
        current_period_end: (subscription as any).current_period_end
          ? new Date(
              (subscription as any).current_period_end * 1000
            ).toISOString()
          : null,
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", subscriptionId)
      .select();

    if (error) {
      console.error("Error updating subscription after payment:", error);
    } else {
      console.log("Successfully updated subscription to active:", data);

      // Also update any user profile data if needed
      if (data && data[0]) {
        const subscriptionData = data[0];
        console.log(
          "Ensuring user has correct plan type:",
          subscriptionData.user_id,
          planType
        );
      }
    }
  } else {
    console.log("No subscription found in invoice:", invoice.id);
  }
}

async function handlePaymentFailed(supabase: any, invoice: Stripe.Invoice) {
  // @ts-ignore - Stripe types can be inconsistent
  const subscriptionId = invoice.subscription;

  if (subscriptionId) {
    // You might want to implement a grace period here
    // For now, we'll just log the failure
    console.log("Payment failed for subscription:", subscriptionId);

    // Optionally update status to 'past_due' or implement retry logic
    const { error } = await supabase
      .from("subscriptions")
      .update({
        status: "past_due",
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", subscriptionId);

    if (error) {
      console.error("Error updating subscription after failed payment:", error);
    }
  }
}

async function handleCustomerCreated(supabase: any, customer: Stripe.Customer) {
  // This is mainly for logging/analytics
  // The main customer linking happens in subscription.created
  console.log("Customer created:", customer.id, customer.email);
}

function getPlanTypeFromPriceId(priceId?: string): string {
  // Map Stripe price IDs to your plan types
  // Replace the price IDs below with your actual Stripe price IDs
  const priceIdToPlan: Record<string, string> = {
    [process.env.STRIPE_COMPANY_OFFICER_PRICE_ID || "price_basic"]: "basic",
    [process.env.STRIPE_BATTALION_CHIEF_PRICE_ID || "price_professional"]:
      "professional",
    [process.env.STRIPE_COMMAND_STAFF_PRICE_ID || "price_enterprise"]:
      "enterprise",
  };

  return priceIdToPlan[priceId || ""] || "trial";
}
