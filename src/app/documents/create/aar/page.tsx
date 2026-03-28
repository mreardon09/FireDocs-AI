"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { checkDocumentLimit, shouldShowUpgradePrompt } from "@/lib/utils/documentLimits";
import DocumentPreviewModal from "@/components/DocumentPreviewModal";
import Link from "next/link";

interface AARFormData {
  title: string;
  incidentNumber: string;
  incidentType: string;
  dateTime: string;
  location: string;
  alarmTime: string;
  arrivalTime: string;
  controlledTime: string;
  clearTime: string;
  unitsDispatched: string;
  personnelCount: number;
  incidentCommander: string;
  incidentSummary: string;
  actionsPerformed: string;
  challengesFaced: string;
  whatWentWell: string;
  areasForImprovement: string;
  lessonsLearned: string;
  trainingRecommendations: string;
  equipmentRecommendations: string;
  procedureRecommendations: string;
}

export default function CreateAARPage() {
  const [loading, setLoading] = useState(false);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [loadingLimit, setLoadingLimit] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<any>(null);
  const [formData, setFormData] = useState<AARFormData>({
    title: "",
    incidentNumber: "",
    incidentType: "",
    dateTime: "",
    location: "",
    alarmTime: "",
    arrivalTime: "",
    controlledTime: "",
    clearTime: "",
    unitsDispatched: "",
    personnelCount: 0,
    incidentCommander: "",
    incidentSummary: "",
    actionsPerformed: "",
    challengesFaced: "",
    whatWentWell: "",
    areasForImprovement: "",
    lessonsLearned: "",
    trainingRecommendations: "",
    equipmentRecommendations: "",
    procedureRecommendations: "",
  });

  const router = useRouter();
  const supabase = createClient();

  // Check document limits on component mount
  useEffect(() => {
    const checkLimits = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const limits = await checkDocumentLimit(user.id);
          setLimitInfo(limits);
        }
      } catch (error) {
        console.error("Error checking document limits:", error);
      } finally {
        setLoadingLimit(false);
      }
    };

    checkLimits();
  }, [supabase]);

  const handleInputChange = (field: keyof AARFormData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // Check document limits before creating
      const limits = await checkDocumentLimit(user.id);
      if (!limits.canCreate) {
        alert(`You've reached your document limit of ${limits.limit} documents. Please upgrade your plan to create more documents.`);
        setLoading(false);
        return;
      }

      // Create document in database
      const { data, error } = await supabase
        .from("documents")
        .insert({
          user_id: user.id,
          document_type: "aar",
          title:
            formData.title ||
            `AAR - ${formData.incidentType || "Incident"} ${
              formData.incidentNumber || ""
            }`,
          content: formData,
          status: "draft",
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating document:", error);
        alert("Error creating document. Please try again.");
        return;
      }

      // Generate AI content
      const generateResponse = await fetch("/api/generate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: data.id,
          documentType: "aar",
          formData: formData,
        }),
      });

      if (!generateResponse.ok) {
        console.error("Error generating document content");
        alert("Error generating document content. Please try again.");
        return;
      }

      // Fetch the updated document with generated content
      const { data: updatedDoc, error: fetchError } = await supabase
        .from("documents")
        .select("*")
        .eq("id", data.id)
        .single();

      if (fetchError || !updatedDoc) {
        console.error("Error fetching generated document:", fetchError);
        router.push(`/documents/${data.id}`);
        return;
      }

      // Show the document in modal
      setGeneratedDocument({
        id: updatedDoc.id,
        title: updatedDoc.title,
        document_type: updatedDoc.document_type,
        generated_content: updatedDoc.generated_content,
      });
      setShowPreview(true);
    } catch (error) {
      console.error("Error creating document:", error);
      alert("Error creating document. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div>
        <div className="mb-8">
          <h1 className="text-2xl text-slate-700 font-outfit">
            Create After Action Report
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Document lessons learned and performance analysis from incident
            response
          </p>
        </div>

        {/* Document Limit Warning */}
        {!loadingLimit && limitInfo && (
          <div className="mb-6">
            {limitInfo.planType === "trial" && (
              <div className={`p-4 rounded-lg border ${
                limitInfo.canCreate 
                  ? "bg-blue-50 border-blue-200" 
                  : "bg-red-50 border-red-200"
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className={`text-sm font-medium ${
                      limitInfo.canCreate ? "text-blue-800" : "text-red-800"
                    }`}>
                      Free Trial: {limitInfo.current}/{limitInfo.limit} documents used
                    </div>
                  </div>
                  {shouldShowUpgradePrompt(limitInfo) && (
                    <Link
                      href="/pricing"
                      className="text-sm font-medium text-primary hover:text-primary/80"
                    >
                      Upgrade Plan →
                    </Link>
                  )}
                </div>
                {!limitInfo.canCreate && (
                  <p className="mt-2 text-sm text-red-600">
                    You've reached your free trial limit. Upgrade to continue creating documents.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Document Title */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Document Information
            </h2>
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-gray-700"
              >
                Document Title
              </label>
              <div className="mt-3">
                <input
                  type="text"
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., AAR - Structure Fire Response - Main Street"
                />
              </div>
            </div>
          </div>

          {/* Incident Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Incident Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Number
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.incidentNumber}
                    onChange={(e) =>
                      handleInputChange("incidentNumber", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Type
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.incidentType}
                    onChange={(e) =>
                      handleInputChange("incidentType", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="e.g., Structure Fire, Vehicle Accident"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Date & Time
                </label>
                <div className="mt-3">
                  <input
                    type="datetime-local"
                    value={formData.dateTime}
                    onChange={(e) =>
                      handleInputChange("dateTime", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Location
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) =>
                      handleInputChange("location", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Response Timeline
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Alarm Time
                </label>
                <div className="mt-3">
                  <input
                    type="time"
                    value={formData.alarmTime}
                    onChange={(e) =>
                      handleInputChange("alarmTime", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Arrival Time
                </label>
                <div className="mt-3">
                  <input
                    type="time"
                    value={formData.arrivalTime}
                    onChange={(e) =>
                      handleInputChange("arrivalTime", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Controlled Time
                </label>
                <div className="mt-3">
                  <input
                    type="time"
                    value={formData.controlledTime}
                    onChange={(e) =>
                      handleInputChange("controlledTime", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Clear Time
                </label>
                <div className="mt-3">
                  <input
                    type="time"
                    value={formData.clearTime}
                    onChange={(e) =>
                      handleInputChange("clearTime", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Response Details */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Response Details
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Units Dispatched
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.unitsDispatched}
                    onChange={(e) =>
                      handleInputChange("unitsDispatched", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="e.g., Engine 1, Truck 2, Rescue 3"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Personnel Count
                </label>
                <div className="mt-3">
                  <input
                    type="number"
                    value={formData.personnelCount}
                    onChange={(e) =>
                      handleInputChange(
                        "personnelCount",
                        parseInt(e.target.value)
                      )
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  Incident Commander
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.incidentCommander}
                    onChange={(e) =>
                      handleInputChange("incidentCommander", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Narrative */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Incident Narrative
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Summary
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.incidentSummary}
                    onChange={(e) =>
                      handleInputChange("incidentSummary", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Provide a brief summary of what occurred"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Actions Performed
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.actionsPerformed}
                    onChange={(e) =>
                      handleInputChange("actionsPerformed", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Detail the actions taken during the response"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Challenges Faced
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.challengesFaced}
                    onChange={(e) =>
                      handleInputChange("challengesFaced", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Describe any difficulties or obstacles encountered"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Performance Analysis */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Performance Analysis
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  What Went Well
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.whatWentWell}
                    onChange={(e) =>
                      handleInputChange("whatWentWell", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Highlight successful aspects of the response"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Areas for Improvement
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.areasForImprovement}
                    onChange={(e) =>
                      handleInputChange("areasForImprovement", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Identify areas that could be improved"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Lessons Learned
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.lessonsLearned}
                    onChange={(e) =>
                      handleInputChange("lessonsLearned", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Key takeaways and learning points"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Recommendations
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Training Recommendations
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.trainingRecommendations}
                    onChange={(e) =>
                      handleInputChange(
                        "trainingRecommendations",
                        e.target.value
                      )
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Recommended training to address identified issues"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Equipment Recommendations
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.equipmentRecommendations}
                    onChange={(e) =>
                      handleInputChange(
                        "equipmentRecommendations",
                        e.target.value
                      )
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Equipment needs or improvements identified"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Procedure Recommendations
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.procedureRecommendations}
                    onChange={(e) =>
                      handleInputChange(
                        "procedureRecommendations",
                        e.target.value
                      )
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Suggested procedural changes or improvements"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || (limitInfo && !limitInfo.canCreate)}
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
            >
              {loading ? "Creating..." : 
               (limitInfo && !limitInfo.canCreate) ? "Upgrade Required" : "Create AAR"}
            </button>
          </div>
        </form>

        {/* Document Preview Modal */}
        {generatedDocument && (
          <DocumentPreviewModal
            isOpen={showPreview}
            onClose={() => setShowPreview(false)}
            document={generatedDocument}
            onNavigateToDocument={() => {
              setShowPreview(false);
              router.push(`/dashboard`);
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
