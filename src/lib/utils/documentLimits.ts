import { createClient } from "@/lib/supabase/client";
import { SUBSCRIPTION_PLANS } from "./constants";

export interface DocumentLimitInfo {
  current: number;
  limit: number;
  remaining: number;
  canCreate: boolean;
  planType: keyof typeof SUBSCRIPTION_PLANS;
}

// Get user's current plan type
export async function getUserPlanType(userId: string): Promise<keyof typeof SUBSCRIPTION_PLANS> {
  const supabase = createClient();
  console.log("🔄 Plan Type: Starting plan detection for user", userId);
  
  try {
    // Add timeout protection for this specific function
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("getUserPlanType timeout")), 10000);
    });

    const planDetectionPromise = async () => {
      console.log("🔄 Plan Type: Checking subscriptions");
      // Check for ANY subscription (active, trialing, incomplete, canceled but still in period) - prioritize paid plans
      const { data: subscriptions, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", userId)
        .or("status.eq.active,status.eq.trialing,status.eq.incomplete,status.eq.canceled")
        .order("created_at", { ascending: false }); // Get most recent first

      const subscription = subscriptions?.[0]; // Take the most recent subscription

      console.log("✅ Plan Type: Subscription query result", { subscription, error: error?.message });
    
      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found" which is expected
        console.error("❌ Plan Type: Subscription query error", error);
        // Don't throw, continue to trial logic
      }

      if (!error && subscription) {
        console.log("🔄 Plan Type: Found subscription, checking status", subscription.status);
        // Check if canceled subscription is still within the current period
        if (subscription.status === 'canceled') {
          const periodEnd = new Date(subscription.current_period_end);
          const now = new Date();
          
          if (now > periodEnd) {
            console.log("🔄 Plan Type: Canceled subscription expired, checking trial");
            // Don't return here, continue to check for trial status
          } else {
            console.log("✅ Plan Type: Using canceled but active subscription", subscription.plan_type);
            return subscription.plan_type as keyof typeof SUBSCRIPTION_PLANS;
          }
        } else {
          // User has active, trialing, or incomplete subscription - give them full plan benefits
          // Incomplete status means payment is still processing, but they should get access
          console.log("✅ Plan Type: Using active subscription", subscription.plan_type);
          return subscription.plan_type as keyof typeof SUBSCRIPTION_PLANS;
        }
      }

      console.log("🔄 Plan Type: Checking past due subscriptions");
      // Check for past_due subscriptions (still give them access with warning)
      const { data: pastDueSubscriptions } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "past_due")
        .order("created_at", { ascending: false });

      const pastDueSubscription = pastDueSubscriptions?.[0];

      if (pastDueSubscription) {
        // User has past due subscription - still give them access but show warning
        console.log("✅ Plan Type: Using past due subscription", pastDueSubscription.plan_type);
        return pastDueSubscription.plan_type as keyof typeof SUBSCRIPTION_PLANS;
      }

      console.log("🔄 Plan Type: No subscription found, checking trial period");
      // No paid subscription found - check if user is still in original trial period
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("created_at")
        .eq("id", userId)
        .single();

      if (profileError || !profile) {
        console.log("✅ Plan Type: No profile found, defaulting to trial");
        return "trial";
      }

      // Check if original trial has expired (14 days)
      const createdAt = new Date(profile.created_at);
      const now = new Date();
      const daysSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

      console.log(`🔄 Plan Type: User created ${daysSinceCreation} days ago`);

      if (daysSinceCreation > 14) {
        // Trial expired, user needs to subscribe
        console.log("✅ Plan Type: Trial expired");
        return "expired";
      }

      console.log("✅ Plan Type: Active trial");
      return "trial";
    };

    return await Promise.race([planDetectionPromise(), timeoutPromise]);
  } catch (error) {
    console.error("❌ Plan Type: Error getting user plan type:", error);
    return "trial";
  }
}

// Get document limit for a plan
export function getDocumentLimit(planType: keyof typeof SUBSCRIPTION_PLANS): number {
  return SUBSCRIPTION_PLANS[planType].documentLimit;
}

// Check if user can create more documents
export async function checkDocumentLimit(userId: string): Promise<DocumentLimitInfo> {
  const supabase = createClient();
  
  try {
    const planType = await getUserPlanType(userId);
    const limit = getDocumentLimit(planType);
    
    // Get current month's document generation count
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-indexed
    
    const { data: usageData, error } = await supabase
      .from("monthly_document_usage")
      .select("documents_created")
      .eq("user_id", userId)
      .eq("year", currentYear)
      .eq("month", currentMonth)
      .maybeSingle();

    if (error) {
      console.error("Error fetching monthly usage:", error);
      throw error;
    }

    const current = usageData?.documents_created || 0;
    const remaining = Math.max(0, limit - current);
    const canCreate = current < limit;

    return {
      current,
      limit,
      remaining,
      canCreate,
      planType,
    };
  } catch (error) {
    console.error("Error checking document limit:", error);
    // Return conservative defaults on error
    return {
      current: 0,
      limit: 3,
      remaining: 3,
      canCreate: true,
      planType: "trial",
    };
  }
}

// Get document usage stats for display
export async function getDocumentUsageStats(userId: string) {
  const supabase = createClient();
  console.log("🔄 Usage Stats: Starting stats calculation for user", userId);
  
  try {
    console.log("🔄 Usage Stats: Checking document limit");
    const limitInfo = await checkDocumentLimit(userId);
    console.log("✅ Usage Stats: Limit info loaded", limitInfo);
    
    const plan = SUBSCRIPTION_PLANS[limitInfo.planType];
    console.log("✅ Usage Stats: Plan info", { planType: limitInfo.planType, planName: plan.name });
    
    console.log("🔄 Usage Stats: Counting total documents");
    // Also get total document count for dashboard stats
    const { count: totalDocuments } = await supabase
      .from("documents")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);
    console.log("✅ Usage Stats: Total documents counted", totalDocuments);
    
    const stats = {
      ...limitInfo,
      planName: plan.name,
      planPrice: plan.price,
      usagePercentage: Math.round((limitInfo.current / limitInfo.limit) * 100),
      isNearLimit: limitInfo.remaining <= 1,
      isAtLimit: limitInfo.remaining === 0,
      totalDocuments: totalDocuments || 0,
      monthlyGenerated: limitInfo.current, // Make it clear this is monthly generated count
    };
    
    console.log("✅ Usage Stats: Final stats calculated", stats);
    return stats;
  } catch (error) {
    console.error("❌ Usage Stats: Error calculating stats:", error);
    throw error;
  }
}

// Helper to format usage display
export function formatUsageDisplay(current: number, limit: number): string {
  return `${current}/${limit}`;
}

// Increment monthly document usage count
export async function incrementMonthlyUsage(userId: string): Promise<void> {
  const supabase = createClient();
  
  try {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-indexed
    
    // First, try to get existing usage record
    const { data: existingUsage } = await supabase
      .from("monthly_document_usage")
      .select("documents_created")
      .eq("user_id", userId)
      .eq("year", currentYear)
      .eq("month", currentMonth)
      .single();

    if (existingUsage) {
      // Update existing record by incrementing
      const { error: updateError } = await supabase
        .from("monthly_document_usage")
        .update({
          documents_created: existingUsage.documents_created + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .eq("year", currentYear)
        .eq("month", currentMonth);
      
      if (updateError) {
        console.error("Error updating monthly usage:", updateError);
        throw updateError;
      }
    } else {
      // Create new record with count of 1
      const { error: insertError } = await supabase
        .from("monthly_document_usage")
        .insert({
          user_id: userId,
          year: currentYear,
          month: currentMonth,
          documents_created: 1,
        });
      
      if (insertError) {
        console.error("Error inserting monthly usage:", insertError);
        throw insertError;
      }
    }
  } catch (error) {
    console.error("Error incrementing monthly usage:", error);
    throw error;
  }
}

// Check if user needs to upgrade
export function shouldShowUpgradePrompt(limitInfo: DocumentLimitInfo): boolean {
  return (limitInfo.planType === "trial" && (limitInfo.remaining <= 1 || !limitInfo.canCreate)) ||
         limitInfo.planType === "expired";
}