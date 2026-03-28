"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { getDocumentUsageStats } from "@/lib/utils/documentLimits";
import { SUBSCRIPTION_PLANS } from "@/lib/utils/constants";

interface UsageStats {
  current: number;
  limit: number;
  remaining: number;
  canCreate: boolean;
  planType: string;
  planName: string;
  planPrice: number;
  usagePercentage: number;
  isNearLimit: boolean;
  isAtLimit: boolean;
  totalDocuments: number;
  monthlyGenerated: number;
}

interface PlanContextType {
  planType: keyof typeof SUBSCRIPTION_PLANS;
  usageStats: UsageStats | null;
  loading: boolean;
  error: string | null;
  refreshPlan: () => Promise<void>;
}

const PlanContext = createContext<PlanContextType | null>(null);

export const usePlan = () => {
  const context = useContext(PlanContext);
  if (!context) {
    throw new Error("usePlan must be used within a PlanProvider");
  }
  return context;
};

interface PlanProviderProps {
  children: React.ReactNode;
}

export const PlanProvider: React.FC<PlanProviderProps> = ({ children }) => {
  const [planType, setPlanType] = useState<keyof typeof SUBSCRIPTION_PLANS>("trial");
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchPlanData = useCallback(async () => {
    try {
      console.log("🔄 PlanContext: Fetching plan data");
      
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        console.log("❌ PlanContext: No user found");
        setLoading(false);
        return;
      }

      console.log("✅ PlanContext: User found, getting usage stats");
      
      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Plan data fetch timeout")), 15000);
      });

      const statsPromise = getDocumentUsageStats(user.id);
      
      const stats = await Promise.race([statsPromise, timeoutPromise]);
      
      console.log("✅ PlanContext: Plan data loaded", stats);
      
      setPlanType(stats.planType as keyof typeof SUBSCRIPTION_PLANS);
      setUsageStats(stats);
      setError(null);
      
    } catch (err) {
      console.error("❌ PlanContext: Error fetching plan data:", err);
      setError(err instanceof Error ? err.message : "Failed to load plan data");
      
      // Set fallback data on error
      setPlanType("trial");
      setUsageStats({
        current: 0,
        limit: 3,
        remaining: 3,
        canCreate: true,
        planType: "trial",
        planName: "Free Trial",
        planPrice: 0,
        usagePercentage: 0,
        isNearLimit: false,
        isAtLimit: false,
        totalDocuments: 0,
        monthlyGenerated: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const refreshPlan = useCallback(async () => {
    console.log("🔄 PlanContext: Manual refresh triggered");
    setLoading(true);
    await fetchPlanData();
  }, [fetchPlanData]);

  useEffect(() => {
    fetchPlanData();
  }, [fetchPlanData]);

  const value: PlanContextType = {
    planType,
    usageStats,
    loading,
    error,
    refreshPlan,
  };

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
};