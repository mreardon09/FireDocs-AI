"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { checkDocumentLimit, shouldShowUpgradePrompt } from "@/lib/utils/documentLimits";
import DocumentPreviewModal from "@/components/DocumentPreviewModal";
import Link from "next/link";

interface IAPFormData {
  title: string;
  incidentName: string;
  incidentNumber: string;
  dateTime: string;
  incidentCommander: string;
  safetyOfficer: string;
  incidentType: string;
  location: string;
  size: string;
  primaryObjective: string;
  strategy: string;
  weather: {
    temperature: number;
    windSpeed: number;
    windDirection: string;
    humidity: number;
  };
  hazards: string;
  resources: string;
  communications: string;
}

export default function CreateIAPPage() {
  const [loading, setLoading] = useState(false);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [loadingLimit, setLoadingLimit] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<any>(null);
  const [formData, setFormData] = useState<IAPFormData>({
    title: "",
    incidentName: "",
    incidentNumber: "",
    dateTime: "",
    incidentCommander: "",
    safetyOfficer: "",
    incidentType: "Structure Fire",
    location: "",
    size: "",
    primaryObjective: "",
    strategy: "Offensive",
    weather: {
      temperature: 70,
      windSpeed: 0,
      windDirection: "N",
      humidity: 50,
    },
    hazards: "",
    resources: "",
    communications: "",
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

  const handleInputChange = (
    field: keyof IAPFormData,
    value: string | number
  ) => {
    if (field === "weather") return; // Handle weather separately

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleWeatherChange = (
    field: keyof IAPFormData["weather"],
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      weather: {
        ...prev.weather,
        [field]: value,
      },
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
          document_type: "iap",
          title:
            formData.title || `IAP - ${formData.incidentName || "Untitled"}`,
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
          documentType: "iap",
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
            Create Incident Action Plan
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Generate a NIMS-compliant Incident Action Plan for your emergency
            response
          </p>
        </div>

        {/* Document Limit Warning */}
        {!loadingLimit && limitInfo && (
          <div className="mb-6">
            {(limitInfo.planType === "trial" || limitInfo.planType === "expired") && (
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
                      {limitInfo.planType === "expired" 
                        ? "Trial Expired: Subscribe to continue"
                        : `Free Trial: ${limitInfo.current}/${limitInfo.limit} documents used`}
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
                    {limitInfo.planType === "expired" 
                      ? "Your 14-day trial has expired. Subscribe to continue creating documents."
                      : "You've reached your free trial limit. Upgrade to continue creating documents."}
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
                  placeholder="e.g., IAP - Structure Fire on Main Street"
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
                  Incident Name
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.incidentName}
                    onChange={(e) =>
                      handleInputChange("incidentName", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Number
                </label>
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
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Date & Time
                </label>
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
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Type
                </label>
                <select
                  value={formData.incidentType}
                  onChange={(e) =>
                    handleInputChange("incidentType", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                >
                  <option value="Structure Fire">Structure Fire</option>
                  <option value="Wildfire">Wildfire</option>
                  <option value="Hazmat">Hazmat</option>
                  <option value="Medical Emergency">Medical Emergency</option>
                  <option value="Technical Rescue">Technical Rescue</option>
                  <option value="Motor Vehicle Accident">
                    Motor Vehicle Accident
                  </option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Incident Commander
                </label>
                <input
                  type="text"
                  value={formData.incidentCommander}
                  onChange={(e) =>
                    handleInputChange("incidentCommander", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Safety Officer
                </label>
                <input
                  type="text"
                  value={formData.safetyOfficer}
                  onChange={(e) =>
                    handleInputChange("safetyOfficer", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                />
              </div>
            </div>
          </div>

          {/* Location & Situation */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Location & Situation
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    handleInputChange("location", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Full address or location description"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Size/Scope
                </label>
                <input
                  type="text"
                  value={formData.size}
                  onChange={(e) => handleInputChange("size", e.target.value)}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., 2-story residential, 50x100 ft"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Strategy
                </label>
                <select
                  value={formData.strategy}
                  onChange={(e) =>
                    handleInputChange("strategy", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                >
                  <option value="Offensive">Offensive</option>
                  <option value="Defensive">Defensive</option>
                  <option value="Transitional">Transitional</option>
                </select>
              </div>
            </div>
          </div>

          {/* Weather */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Weather Conditions
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Temperature (°F)
                </label>
                <input
                  type="number"
                  value={formData.weather.temperature}
                  onChange={(e) =>
                    handleWeatherChange("temperature", parseInt(e.target.value))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Wind Speed (mph)
                </label>
                <input
                  type="number"
                  value={formData.weather.windSpeed}
                  onChange={(e) =>
                    handleWeatherChange("windSpeed", parseInt(e.target.value))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Wind Direction
                </label>
                <select
                  value={formData.weather.windDirection}
                  onChange={(e) =>
                    handleWeatherChange("windDirection", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                >
                  <option value="N">N</option>
                  <option value="NE">NE</option>
                  <option value="E">E</option>
                  <option value="SE">SE</option>
                  <option value="S">S</option>
                  <option value="SW">SW</option>
                  <option value="W">W</option>
                  <option value="NW">NW</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Humidity (%)
                </label>
                <input
                  type="number"
                  value={formData.weather.humidity}
                  onChange={(e) =>
                    handleWeatherChange("humidity", parseInt(e.target.value))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                />
              </div>
            </div>
          </div>

          {/* Mission & Resources */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Mission & Resources
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Primary Objective
                </label>
                <textarea
                  value={formData.primaryObjective}
                  onChange={(e) =>
                    handleInputChange("primaryObjective", e.target.value)
                  }
                  rows={3}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Primary mission objective"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Hazards
                </label>
                <textarea
                  value={formData.hazards}
                  onChange={(e) => handleInputChange("hazards", e.target.value)}
                  rows={2}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Known hazards and safety concerns"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Resources
                </label>
                <textarea
                  value={formData.resources}
                  onChange={(e) =>
                    handleInputChange("resources", e.target.value)
                  }
                  rows={2}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Assigned resources and personnel"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Communications
                </label>
                <textarea
                  value={formData.communications}
                  onChange={(e) =>
                    handleInputChange("communications", e.target.value)
                  }
                  rows={2}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Radio frequencies and communication plan"
                />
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
               (limitInfo && !limitInfo.canCreate) ? "Upgrade Required" : "Create IAP"}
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
