import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserPlanType, checkDocumentLimit } from "@/lib/utils/documentLimits";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get all subscription data for debugging
    const { data: allSubscriptions } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id);

    // Get profile data
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    // Get plan type using our function
    const planType = await getUserPlanType(user.id);
    
    // Get limit info
    const limitInfo = await checkDocumentLimit(user.id);

    return NextResponse.json({
      user_id: user.id,
      user_email: user.email,
      all_subscriptions: allSubscriptions,
      profile_data: profile,
      detected_plan_type: planType,
      limit_info: limitInfo,
      debug_timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error in debug-subscription API:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error },
      { status: 500 }
    );
  }
}