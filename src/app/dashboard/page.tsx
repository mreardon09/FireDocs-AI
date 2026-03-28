"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Link from "next/link";
import { DOCUMENT_TYPES } from "@/lib/utils/constants";
import { ArrowRight, FileText, Calendar, Zap, AlertCircle } from "lucide-react";
import { getIcon } from "@/lib/utils/icons";
import { useSearchParams } from "next/navigation";
import { usePlan } from "@/contexts/PlanContext";

interface Document {
  id: string;
  title: string;
  document_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export default function DashboardPage() {
  const [recentDocuments, setRecentDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const searchParams = useSearchParams();
  const supabase = createClient();
  const { usageStats, planType, loading: planLoading, refreshPlan } = usePlan();

  // Handle subscription success
  useEffect(() => {
    const success = searchParams.get("success");
    const shouldRefresh = searchParams.get("refresh");

    if (success === "true" || shouldRefresh === "true") {
      console.log("✅ Dashboard: Subscription success detected");
      setShowSuccessMessage(true);
      // Refresh plan context to reflect new subscription
      refreshPlan();
      // Clear the URL parameter
      window.history.replaceState({}, "", "/dashboard");
      // Hide success message after 5 seconds
      setTimeout(() => setShowSuccessMessage(false), 5000);
    }
  }, [searchParams, refreshPlan]);

  useEffect(() => {
    const fetchRecentDocuments = async () => {
      const startTime = Date.now();
      console.log("🔄 Dashboard: Starting data fetch");

      try {
        console.log("🔄 Dashboard: Getting user");
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          console.log("❌ Dashboard: No user found");
          return;
        }
        console.log("✅ Dashboard: User found", user.id);

        console.log("🔄 Dashboard: Fetching recent documents");
        // Fetch recent documents
        const { data: recentDocs } = await supabase
          .from("documents")
          .select("id, title, document_type, status, created_at, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(5);
        console.log(
          "✅ Dashboard: Recent docs loaded",
          recentDocs?.length || 0
        );

        setRecentDocuments(recentDocs || []);

        const endTime = Date.now();
        console.log(
          `✅ Dashboard: Data fetch completed in ${endTime - startTime}ms`
        );
      } catch (error) {
        console.error("❌ Dashboard: Error fetching dashboard data:", error);
        setRecentDocuments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentDocuments();
  }, [supabase]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      draft: "bg-yellow-100 text-yellow-800",
      generated: "bg-blue-100 text-blue-800",
      completed: "bg-green-100 text-green-800",
    };

    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          statusColors[status as keyof typeof statusColors] ||
          "bg-gray-100 text-gray-800"
        }`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Subscription Success Message */}
        {showSuccessMessage && (
          <div className="border rounded-lg p-4 bg-green-50 border-green-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Zap className="h-5 w-5 text-green-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800">
                  Payment successful!
                </p>
                <p className="text-sm text-green-700">
                  Your subscription is now active. Refresh the page if you don't
                  see your updated plan.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Trial Status Card */}
        {usageStats?.planType === "trial" && (
          <div className="bg-gradient-to-r from-primary/10 to-white border border-primary/20 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Zap className="h-8 w-8 text-secondary-700" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-secondary-700">
                    Free Trial Active
                  </h3>
                  <p className="text-sm text-secondary-700">
                    You have {usageStats.remaining} of {usageStats.limit}{" "}
                    documents remaining in your 14-day trial.
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0">
                <Link
                  href="/billing"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 transition-colors"
                >
                  Upgrade Now
                </Link>
              </div>
            </div>
          </div>
        )}
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-700 font-outfit">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome back! Here&apos;s an overview of your fire department
            documents.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Documents
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {planLoading ? "..." : usageStats?.totalDocuments || 0}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Generated This Month
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {planLoading ? "..." : usageStats?.monthlyGenerated || 0}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  {usageStats?.isAtLimit ? (
                    <AlertCircle className="h-6 w-6 text-red-500" />
                  ) : usageStats?.isNearLimit ? (
                    <AlertCircle className="h-6 w-6 text-yellow-500" />
                  ) : (
                    <Zap className="h-6 w-6 text-primary" />
                  )}
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {usageStats?.planName || "Plan Usage"}
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {planLoading || !usageStats
                        ? "..."
                        : `${usageStats.current}/${usageStats.limit} used`}
                    </dd>
                    {usageStats?.planType === "trial" && (
                      <dd className="text-xs text-gray-500 mt-1">
                        {usageStats.remaining} remaining
                      </dd>
                    )}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upgrade Banner */}
        {((usageStats?.planType === "trial" &&
          (usageStats?.isNearLimit || usageStats?.isAtLimit)) ||
          usageStats?.planType === "expired") && (
          <div
            className={`rounded-lg p-4 ${
              usageStats?.isAtLimit || usageStats?.planType === "expired"
                ? "bg-red-50 border border-red-200"
                : "bg-yellow-50 border border-yellow-200"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <AlertCircle
                  className={`h-5 w-5 mr-3 ${
                    usageStats?.isAtLimit || usageStats?.planType === "expired"
                      ? "text-red-500"
                      : "text-yellow-500"
                  }`}
                />
                <div>
                  <h3
                    className={`text-sm font-medium ${
                      usageStats?.isAtLimit ||
                      usageStats?.planType === "expired"
                        ? "text-red-800"
                        : "text-yellow-800"
                    }`}
                  >
                    {usageStats?.planType === "expired"
                      ? "Trial Period Expired"
                      : usageStats?.isAtLimit
                      ? "Trial Limit Reached"
                      : "Trial Limit Nearly Reached"}
                  </h3>
                  <p
                    className={`text-sm ${
                      usageStats?.isAtLimit ||
                      usageStats?.planType === "expired"
                        ? "text-red-600"
                        : "text-yellow-600"
                    }`}
                  >
                    {usageStats?.planType === "expired"
                      ? "Your 14-day trial period has ended. Subscribe to continue creating documents."
                      : usageStats?.isAtLimit
                      ? "You've used all 3 documents in your free trial. Upgrade to continue creating documents."
                      : `You have ${usageStats?.remaining} document${
                          usageStats?.remaining === 1 ? "" : "s"
                        } remaining in your free trial.`}
                  </p>
                </div>
              </div>
              <Link
                href="/billing"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 transition-colors"
              >
                Upgrade Now
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4 font-outfit">
              Create New Document
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {Object.entries(DOCUMENT_TYPES).map(([key, docType]) => {
                const IconComponent = getIcon(docType.icon);
                const canCreate =
                  !usageStats?.isAtLimit && usageStats?.planType !== "expired";
                return (
                  <div key={key} className="relative">
                    {canCreate ? (
                      <Link
                        href={`/documents/create/${key}`}
                        className="flex flex-col h-full group bg-white p-4 border border-gray-200 rounded-lg hover:border-primary/30 hover:shadow-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                      >
                        <div>
                          <span className="rounded-lg inline-flex p-2 bg-primary/10 text-primary">
                            <IconComponent className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="mt-3 flex-1 flex flex-col">
                          <h3 className="text-base font-medium font-outfit text-gray-900 group-hover:text-primary transition-colors">
                            {docType.name}
                          </h3>
                          <p className="mt-1 text-sm text-gray-500 flex-1">
                            {docType.description}
                          </p>
                        </div>
                        <span
                          className="pointer-events-none absolute top-4 right-4 text-gray-300 group-hover:text-primary transition-colors"
                          aria-hidden="true"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </Link>
                    ) : (
                      <div className="flex flex-col h-full bg-gray-50 p-4 border border-gray-200 rounded-lg opacity-60 cursor-not-allowed">
                        <div>
                          <span className="rounded-lg inline-flex p-2 bg-gray-200 text-gray-400">
                            <IconComponent className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="mt-3 flex-1 flex flex-col">
                          <h3 className="text-base font-medium font-outfit text-gray-500">
                            {docType.name}
                          </h3>
                          <p className="mt-1 text-sm text-gray-400 flex-1">
                            {docType.description}
                          </p>
                          <p className="mt-2 text-xs text-red-500">
                            Upgrade required
                          </p>
                        </div>
                        <span
                          className="pointer-events-none absolute top-4 right-4 text-gray-300"
                          aria-hidden="true"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Documents */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900 font-outfit">
                Recent Documents
              </h3>
              <Link
                href="/documents"
                className="text-sm text-primary hover:text-primary/80"
              >
                View all →
              </Link>
            </div>

            {loading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : recentDocuments.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2 font-outfit">
                  No documents yet
                </h3>
                <p className="text-gray-500 mb-4">
                  Get started by creating your first document
                </p>
              </div>
            ) : (
              <div className="overflow-hidden">
                <ul className="divide-y divide-gray-200">
                  {recentDocuments.map((doc) => (
                    <li key={doc.id} className="py-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          {(() => {
                            const docType =
                              DOCUMENT_TYPES[
                                doc.document_type as keyof typeof DOCUMENT_TYPES
                              ];
                            const IconComponent = docType
                              ? getIcon(docType.icon)
                              : FileText;
                            return (
                              <IconComponent className="h-6 w-6 text-gray-400" />
                            );
                          })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {doc.title}
                          </p>
                          <p className="text-sm text-gray-500">
                            {DOCUMENT_TYPES[
                              doc.document_type as keyof typeof DOCUMENT_TYPES
                            ]?.name || doc.document_type}{" "}
                            • Updated {formatDate(doc.updated_at)}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          {getStatusBadge(doc.status)}
                        </div>
                        <div className="flex-shrink-0">
                          <Link
                            href={`/documents/${doc.id}`}
                            className="text-primary hover:text-primary/80 text-sm font-medium"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
