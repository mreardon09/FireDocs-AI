"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { CheckIcon, CreditCard, Calendar, AlertCircle } from "lucide-react";
import { SUBSCRIPTION_PLANS } from "@/lib/utils/constants";
import { usePlan } from "@/contexts/PlanContext";

interface Subscription {
  id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  plan_type: string;
  current_period_start: string;
  current_period_end: string;
  created_at: string;
}

interface User {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
  };
}

const tiers = [
  {
    id: "basic",
    name: SUBSCRIPTION_PLANS.basic.name,
    price: SUBSCRIPTION_PLANS.basic.price,
    description:
      "Perfect for company officers managing station-level documentation needs.",
    features: SUBSCRIPTION_PLANS.basic.features,
    mostPopular: false,
  },
  {
    id: "professional",
    name: SUBSCRIPTION_PLANS.professional.name,
    price: SUBSCRIPTION_PLANS.professional.price,
    description:
      "Ideal for battalion chiefs overseeing multiple stations and operations.",
    features: SUBSCRIPTION_PLANS.professional.features,
    mostPopular: true,
  },
  {
    id: "enterprise",
    name: SUBSCRIPTION_PLANS.enterprise.name,
    price: SUBSCRIPTION_PLANS.enterprise.price,
    description:
      "For command staff requiring maximum capacity and department-wide customization.",
    features: SUBSCRIPTION_PLANS.enterprise.features,
    mostPopular: false,
  },
];

export default function BillingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const { refreshPlan } = usePlan();
  const supabase = createClient();

  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        // Refresh plan context to ensure we have latest data
        await refreshPlan();

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        setUser(user as User);

        // Fetch user's subscription
        const { data: subscriptionData } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (subscriptionData) {
          setSubscription(subscriptionData);
        }
      } catch (error) {
        console.error("Error fetching billing data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBillingData();
  }, [supabase, refreshPlan]);

  const handleSubscribe = async (planId: string) => {
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planId,
          userEmail: user?.email,
        }),
      });

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error("Error creating checkout session:", error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { bg: "bg-green-100 text-green-800", text: "Active" },
      trialing: { bg: "bg-blue-100 text-blue-800", text: "Trial" },
      past_due: { bg: "bg-yellow-100 text-yellow-800", text: "Past Due" },
      cancelled: { bg: "bg-gray-100 text-gray-800", text: "Cancelled" },
      incomplete: {
        bg: "bg-orange-100 text-orange-800",
        text: "Payment Processing",
      },
      incomplete_expired: {
        bg: "bg-red-100 text-red-800",
        text: "Payment Failed",
      },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      bg: "bg-gray-100 text-gray-800",
      text: status.charAt(0).toUpperCase() + status.slice(1),
    };

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg}`}
      >
        {config.text}
      </span>
    );
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-700 font-outfit">
            Billing & Subscription
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your subscription and billing information.
          </p>
        </div>

        {/* Current Subscription Status */}
        {subscription ? (
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 font-outfit">
                Current Subscription
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex items-center">
                  <CreditCard className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {SUBSCRIPTION_PLANS[
                        subscription.plan_type as keyof typeof SUBSCRIPTION_PLANS
                      ]?.name || subscription.plan_type}
                    </p>
                    <p className="text-sm text-gray-500">
                      $
                      {SUBSCRIPTION_PLANS[
                        subscription.plan_type as keyof typeof SUBSCRIPTION_PLANS
                      ]?.price || "0"}
                      /month
                    </p>
                  </div>
                </div>
                <div className="flex items-center">
                  <div className="mr-3">
                    {getStatusBadge(subscription.status)}
                  </div>
                </div>
                <div className="flex items-center">
                  <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Next billing date
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatDate(subscription.current_period_end)}
                    </p>
                  </div>
                </div>
              </div>

              {subscription.status === "past_due" && (
                <div className="mt-4 rounded-md bg-yellow-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <AlertCircle className="h-5 w-5 text-yellow-400" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">
                        Payment Past Due
                      </h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>
                          Your payment is past due. Please update your payment
                          method to continue using FireDocs.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {subscription.status === "incomplete" && (
                <div className="mt-4 rounded-md bg-orange-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <AlertCircle className="h-5 w-5 text-orange-400" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-orange-800">
                        Payment Processing
                      </h3>
                      <div className="mt-2 text-sm text-orange-700">
                        <p>
                          Your payment is being processed. You have full access
                          to your plan while we confirm payment. This usually
                          takes a few minutes.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="text-center">
                <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  Free Trial Active
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  You're currently on the free trial. Subscribe now to get
                  instant access to more documents and premium features.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Pricing Plans */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-6 font-outfit">
              Subscription Plans
            </h3>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {tiers.map((tier) => (
                <div
                  key={tier.id}
                  className={`relative rounded-lg border ${
                    tier.mostPopular
                      ? "border-primary shadow-md"
                      : "border-gray-200"
                  } p-6 ${
                    subscription?.plan_type === tier.id ? "bg-primary/5" : ""
                  }`}
                >
                  {tier.mostPopular && (
                    <div className="absolute -top-3 left-6">
                      <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-medium text-white">
                        Most popular
                      </span>
                    </div>
                  )}

                  {subscription?.plan_type === tier.id && (
                    <div className="absolute -top-3 right-6">
                      <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                        Current Plan
                      </span>
                    </div>
                  )}

                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      {tier.name}
                    </h3>
                    <p className="mt-2 text-sm text-gray-500">
                      {tier.description}
                    </p>
                    <p className="mt-4">
                      <span className="text-3xl font-bold text-gray-900">
                        ${tier.price}
                      </span>
                      <span className="text-sm font-medium text-gray-500">
                        /month
                      </span>
                    </p>

                    <ul className="mt-6 space-y-3">
                      {tier.features.map((feature) => (
                        <li key={feature} className="flex items-start">
                          <CheckIcon className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                          <span className="ml-3 text-sm text-gray-700">
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {subscription?.plan_type === tier.id ? (
                      <button
                        disabled
                        className="mt-8 w-full rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-500 cursor-not-allowed"
                      >
                        Current Plan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSubscribe(tier.id)}
                        className={`mt-8 w-full rounded-md px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          tier.mostPopular
                            ? "bg-primary text-white hover:bg-primary/90 focus:ring-primary"
                            : "bg-white text-primary border border-primary hover:bg-primary/5 focus:ring-primary"
                        }`}
                      >
                        {subscription ? "Upgrade Now" : "Get Instant Access"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
