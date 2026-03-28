"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { checkDocumentLimit, shouldShowUpgradePrompt } from "@/lib/utils/documentLimits";
import DocumentPreviewModal from "@/components/DocumentPreviewModal";
import { BUILDING_TYPES, CONSTRUCTION_TYPES } from "@/lib/utils/constants";
import Link from "next/link";

interface PreIncidentFormData {
  title: string;
  buildingName: string;
  address: string;
  buildingType: string;
  constructionType: string;
  yearBuilt: number;
  squareFootage: number;
  stories: number;
  basement: boolean;
  occupancyType: string;
  maxOccupancy: number;
  operatingHours: string;
  fireHazards: string;
  chemicalHazards: string;
  sprinklerSystem: boolean;
  fireAlarmSystem: boolean;
  primaryAccess: string;
  keyBoxLocation: string;
  specialConsiderations: string;
}

export default function CreatePreIncidentPage() {
  const [loading, setLoading] = useState(false);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [loadingLimit, setLoadingLimit] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<any>(null);
  const [formData, setFormData] = useState<PreIncidentFormData>({
    title: "",
    buildingName: "",
    address: "",
    buildingType: "Commercial",
    constructionType: "Type I",
    yearBuilt: new Date().getFullYear(),
    squareFootage: 0,
    stories: 1,
    basement: false,
    occupancyType: "",
    maxOccupancy: 0,
    operatingHours: "",
    fireHazards: "",
    chemicalHazards: "",
    sprinklerSystem: false,
    fireAlarmSystem: false,
    primaryAccess: "",
    keyBoxLocation: "",
    specialConsiderations: "",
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

  const handleInputChange = (field: keyof PreIncidentFormData, value: any) => {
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
          document_type: "pre-incident",
          title:
            formData.title ||
            `Pre-Incident Plan - ${formData.buildingName || "Untitled"}`,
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
          documentType: "pre-incident",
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
            Create Pre-Incident Plan
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create a detailed pre-incident plan for target hazards and high-risk
            occupancies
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
                  placeholder="e.g., Pre-Incident Plan - Main Street Office Building"
                />
              </div>
            </div>
          </div>

          {/* Building Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Building Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Building Name
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.buildingName}
                    onChange={(e) =>
                      handleInputChange("buildingName", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Address
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) =>
                      handleInputChange("address", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Building Type
                </label>
                <div className="mt-3">
                  <select
                    value={formData.buildingType}
                    onChange={(e) =>
                      handleInputChange("buildingType", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    {BUILDING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Construction Type
                </label>
                <div className="mt-3">
                  <select
                    value={formData.constructionType}
                    onChange={(e) =>
                      handleInputChange("constructionType", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    {CONSTRUCTION_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Year Built
                </label>
                <div className="mt-3">
                  <input
                    type="number"
                    value={formData.yearBuilt}
                    onChange={(e) =>
                      handleInputChange("yearBuilt", parseInt(e.target.value))
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Square Footage
                </label>
                <div className="mt-3">
                  <input
                    type="number"
                    value={formData.squareFootage}
                    onChange={(e) =>
                      handleInputChange(
                        "squareFootage",
                        parseInt(e.target.value)
                      )
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Occupancy Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Occupancy Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Occupancy Type
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.occupancyType}
                    onChange={(e) =>
                      handleInputChange("occupancyType", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="e.g., Office, Retail, Assembly"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Maximum Occupancy
                </label>
                <div className="mt-3">
                  <input
                    type="number"
                    value={formData.maxOccupancy}
                    onChange={(e) =>
                      handleInputChange(
                        "maxOccupancy",
                        parseInt(e.target.value)
                      )
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  Operating Hours
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.operatingHours}
                    onChange={(e) =>
                      handleInputChange("operatingHours", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="e.g., Monday-Friday 8AM-6PM"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Hazards */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Hazard Assessment
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Fire Hazards
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.fireHazards}
                    onChange={(e) =>
                      handleInputChange("fireHazards", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Describe potential fire hazards and risks"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Chemical Hazards
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.chemicalHazards}
                    onChange={(e) =>
                      handleInputChange("chemicalHazards", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="List any hazardous materials or chemicals present"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Fire Protection Systems */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Fire Protection Systems
            </h2>
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="sprinklerSystem"
                  checked={formData.sprinklerSystem}
                  onChange={(e) =>
                    handleInputChange("sprinklerSystem", e.target.checked)
                  }
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                />
                <label
                  htmlFor="sprinklerSystem"
                  className="ml-2 block text-sm text-gray-900"
                >
                  Sprinkler System Present
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="fireAlarmSystem"
                  checked={formData.fireAlarmSystem}
                  onChange={(e) =>
                    handleInputChange("fireAlarmSystem", e.target.checked)
                  }
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                />
                <label
                  htmlFor="fireAlarmSystem"
                  className="ml-2 block text-sm text-gray-900"
                >
                  Fire Alarm System Present
                </label>
              </div>
            </div>
          </div>

          {/* Access Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Access Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Primary Access
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.primaryAccess}
                    onChange={(e) =>
                      handleInputChange("primaryAccess", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Main entrance location"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Key Box Location
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.keyBoxLocation}
                    onChange={(e) =>
                      handleInputChange("keyBoxLocation", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Knox box or key holder location"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Special Considerations */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Special Considerations
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Additional Notes
              </label>
              <div className="mt-3">
                <textarea
                  value={formData.specialConsiderations}
                  onChange={(e) =>
                    handleInputChange("specialConsiderations", e.target.value)
                  }
                  rows={4}
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="Any additional information, special procedures, or considerations for emergency response"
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
               (limitInfo && !limitInfo.canCreate) ? "Upgrade Required" : "Create Pre-Incident Plan"}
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
