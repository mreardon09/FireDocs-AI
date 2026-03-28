import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

// Map plan IDs to Stripe price IDs
// You'll need to update these with your actual Stripe price IDs from your Stripe dashboard
const PRICE_ID_MAP: Record<string, string> = {
  basic: process.env.STRIPE_COMPANY_OFFICER_PRICE_ID || "price_basic",
  professional:
    process.env.STRIPE_BATTALION_CHIEF_PRICE_ID || "price_professional",
  enterprise: process.env.STRIPE_COMMAND_STAFF_PRICE_ID || "price_enterprise",
};

export async function POST(request: NextRequest) {
  try {
    const { planId, userEmail } = await request.json();

    if (!planId || !userEmail) {
      return NextResponse.json(
        { error: "Plan ID and user email are required" },
        { status: 400 }
      );
    }

    const priceId = PRICE_ID_MAP[planId];
    if (!priceId) {
      return NextResponse.json({ error: "Invalid plan ID" }, { status: 400 });
    }

    const supabase = await createClient();

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user already has a Stripe customer ID
    let customerId: string;

    const { data: existingSubscription } = await supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .single();

    if (existingSubscription?.stripe_customer_id) {
      customerId = existingSubscription.stripe_customer_id;
    } else {
      // Create a new Stripe customer
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: {
          user_id: user.id,
          user_email: userEmail,
        },
      });
      customerId = customer.id;
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      billing_address_collection: "required",
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
      }/dashboard?success=true&refresh=true`,
      cancel_url: `${
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
      }/billing?canceled=true`,
      metadata: {
        user_id: user.id,
        plan_id: planId,
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan_id: planId,
        },
      },
      allow_promotion_codes: true,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
