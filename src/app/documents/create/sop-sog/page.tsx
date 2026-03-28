"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { checkDocumentLimit, shouldShowUpgradePrompt } from "@/lib/utils/documentLimits";
import DocumentPreviewModal from "@/components/DocumentPreviewModal";
import Link from "next/link";

interface SOPSOGFormData {
  title: string;
  // Department Information
  departmentName: string;
  divisionUnit: string;
  effectiveDate: string;
  revisionNumber: string;
  supersedes: string;

  // Approval/Authority
  preparedBy: string;
  reviewedBy: string;
  approvedBy: string;
  authorityReference: string;

  // Document Classification
  classification: string;
  distribution: string;

  // Compliance References
  nfpaStandards: string;
  cfrs: string;
  nimsCompliance: string;
  localOrdinances: string;
  otherReferences: string;

  // Core Content
  purpose: string;
  scope: string;
  definitions: string;
  rolesResponsibilities: string;
  procedures: string;

  // Resources & Equipment
  requiredEquipment: string;
  personnelRequirements: string;
  safetyConsiderations: string;

  // Training & Qualifications
  trainingRequirements: string;
  certificationNeeded: string;
  competencyStandards: string;

  // Forms & Documentation
  formsChecklists: string;
  recordKeeping: string;
  reportingRequirements: string;

  // Review & Revision
  reviewCycle: string;
  revisionTriggers: string;
  revisionHistory: string;

  // Additional
  relatedDocuments: string;
  attachments: string;
  contactInformation: string;
}

export default function CreateSOPSOGPage() {
  const [loading, setLoading] = useState(false);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [loadingLimit, setLoadingLimit] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<any>(null);
  const [formData, setFormData] = useState<SOPSOGFormData>({
    title: "",
    // Department Information
    departmentName: "",
    divisionUnit: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    revisionNumber: "1.0",
    supersedes: "",

    // Approval/Authority
    preparedBy: "",
    reviewedBy: "",
    approvedBy: "",
    authorityReference: "",

    // Document Classification
    classification: "Internal",
    distribution: "All Personnel",

    // Compliance References
    nfpaStandards: "",
    cfrs: "",
    nimsCompliance: "",
    localOrdinances: "",
    otherReferences: "",

    // Core Content
    purpose: "",
    scope: "",
    definitions: "",
    rolesResponsibilities: "",
    procedures: "",

    // Resources & Equipment
    requiredEquipment: "",
    personnelRequirements: "",
    safetyConsiderations: "",

    // Training & Qualifications
    trainingRequirements: "",
    certificationNeeded: "",
    competencyStandards: "",

    // Forms & Documentation
    formsChecklists: "",
    recordKeeping: "",
    reportingRequirements: "",

    // Review & Revision
    reviewCycle: "Annually",
    revisionTriggers: "",
    revisionHistory: "",

    // Additional
    relatedDocuments: "",
    attachments: "",
    contactInformation: "",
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

  const handleInputChange = (field: keyof SOPSOGFormData, value: any) => {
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
          document_type: "sop-sog",
          title: formData.title || "SOP/SOG - Untitled",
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
          documentType: "sop-sog",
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
          <h1 className="text-2xl  text-slate-700 font-outfit">
            Create SOP/SOG
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create Standard Operating Procedures and Standard Operating
            Guidelines for your fire department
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
                  placeholder="e.g., SOP 001 - Structure Fire Operations"
                  required
                />
              </div>
            </div>
          </div>

          {/* Department Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Department Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Department Name
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.departmentName}
                    onChange={(e) =>
                      handleInputChange("departmentName", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Full department name"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Division/Unit
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.divisionUnit}
                    onChange={(e) =>
                      handleInputChange("divisionUnit", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Specific division or unit"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Effective Date
                </label>
                <div className="mt-3">
                  <input
                    type="date"
                    value={formData.effectiveDate}
                    onChange={(e) =>
                      handleInputChange("effectiveDate", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Revision Number
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.revisionNumber}
                    onChange={(e) =>
                      handleInputChange("revisionNumber", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="1.0"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  Supersedes
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.supersedes}
                    onChange={(e) =>
                      handleInputChange("supersedes", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Previous version or document this replaces"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Approval/Authority */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Approval & Authority
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Prepared By
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.preparedBy}
                    onChange={(e) =>
                      handleInputChange("preparedBy", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Name and title of preparer"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Reviewed By
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.reviewedBy}
                    onChange={(e) =>
                      handleInputChange("reviewedBy", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Name and title of reviewer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Approved By
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.approvedBy}
                    onChange={(e) =>
                      handleInputChange("approvedBy", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Fire Chief or authorizing official"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Authority Reference
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.authorityReference}
                    onChange={(e) =>
                      handleInputChange("authorityReference", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Legal authority for this document"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Document Classification */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Document Classification
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Classification
                </label>
                <div className="mt-3">
                  <select
                    value={formData.classification}
                    onChange={(e) =>
                      handleInputChange("classification", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    <option value="Internal">Internal</option>
                    <option value="Public">Public</option>
                    <option value="Confidential">Confidential</option>
                    <option value="Restricted">Restricted</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Distribution
                </label>
                <div className="mt-3">
                  <select
                    value={formData.distribution}
                    onChange={(e) =>
                      handleInputChange("distribution", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    <option value="All Personnel">All Personnel</option>
                    <option value="Suppression Only">Suppression Only</option>
                    <option value="Officers Only">Officers Only</option>
                    <option value="Specialized Units">Specialized Units</option>
                    <option value="Administrative">Administrative</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Compliance References */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Compliance References
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  NFPA Standards
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.nfpaStandards}
                    onChange={(e) =>
                      handleInputChange("nfpaStandards", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="e.g., NFPA 1500, NFPA 1710"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Code of Federal Regulations (CFRs)
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.cfrs}
                    onChange={(e) => handleInputChange("cfrs", e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Applicable CFR references"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  NIMS Compliance
                </label>
                <div className="mt-3">
                  <select
                    value={formData.nimsCompliance}
                    onChange={(e) =>
                      handleInputChange("nimsCompliance", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    <option value="">Select NIMS compliance level</option>
                    <option value="Fully Compliant">Fully Compliant</option>
                    <option value="Partially Compliant">
                      Partially Compliant
                    </option>
                    <option value="Not Applicable">Not Applicable</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Local Ordinances
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.localOrdinances}
                    onChange={(e) =>
                      handleInputChange("localOrdinances", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Local codes and ordinances"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Other References
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.otherReferences}
                    onChange={(e) =>
                      handleInputChange("otherReferences", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Additional standards, policies, or references"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Core Content */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Core Content
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Purpose
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.purpose}
                    onChange={(e) =>
                      handleInputChange("purpose", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="State the purpose and objectives of this SOP/SOG"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Scope
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.scope}
                    onChange={(e) => handleInputChange("scope", e.target.value)}
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Define the scope and applicability"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Definitions
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.definitions}
                    onChange={(e) =>
                      handleInputChange("definitions", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Define key terms and acronyms used in this document"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Roles & Responsibilities
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.rolesResponsibilities}
                    onChange={(e) =>
                      handleInputChange("rolesResponsibilities", e.target.value)
                    }
                    rows={5}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Define roles and responsibilities for all personnel"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Procedures
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.procedures}
                    onChange={(e) =>
                      handleInputChange("procedures", e.target.value)
                    }
                    rows={8}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Detail the step-by-step procedures to be followed"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Resources & Equipment */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Resources & Equipment
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Required Equipment
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.requiredEquipment}
                    onChange={(e) =>
                      handleInputChange("requiredEquipment", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="List all required equipment and tools"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Personnel Requirements
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.personnelRequirements}
                    onChange={(e) =>
                      handleInputChange("personnelRequirements", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Minimum personnel requirements and qualifications"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Safety Considerations
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.safetyConsiderations}
                    onChange={(e) =>
                      handleInputChange("safetyConsiderations", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Critical safety considerations and precautions"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Training & Qualifications */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Training & Qualifications
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Training Requirements
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.trainingRequirements}
                    onChange={(e) =>
                      handleInputChange("trainingRequirements", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Required training for personnel to perform these procedures"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Certification Needed
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.certificationNeeded}
                    onChange={(e) =>
                      handleInputChange("certificationNeeded", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Required certifications or credentials"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Competency Standards
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.competencyStandards}
                    onChange={(e) =>
                      handleInputChange("competencyStandards", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Performance standards and evaluation criteria"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Forms & Documentation */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Forms & Documentation
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Forms & Checklists
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.formsChecklists}
                    onChange={(e) =>
                      handleInputChange("formsChecklists", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="List of required forms and checklists"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Record Keeping
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.recordKeeping}
                    onChange={(e) =>
                      handleInputChange("recordKeeping", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Documentation and record keeping requirements"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Reporting Requirements
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.reportingRequirements}
                    onChange={(e) =>
                      handleInputChange("reportingRequirements", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Required reports and notification procedures"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Review & Revision */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Review & Revision
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Review Cycle
                </label>
                <div className="mt-3">
                  <select
                    value={formData.reviewCycle}
                    onChange={(e) =>
                      handleInputChange("reviewCycle", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    <option value="Annually">Annually</option>
                    <option value="Bi-annually">Bi-annually</option>
                    <option value="Every 3 years">Every 3 years</option>
                    <option value="As needed">As needed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Revision Triggers
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.revisionTriggers}
                    onChange={(e) =>
                      handleInputChange("revisionTriggers", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Events or changes that trigger document revision"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Revision History
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.revisionHistory}
                    onChange={(e) =>
                      handleInputChange("revisionHistory", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Previous revisions and major changes"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Additional Information
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Related Documents
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.relatedDocuments}
                    onChange={(e) =>
                      handleInputChange("relatedDocuments", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Cross-referenced SOPs, policies, or procedures"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Attachments
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.attachments}
                    onChange={(e) =>
                      handleInputChange("attachments", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="List of appendices, diagrams, forms, or reference materials"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Contact Information
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.contactInformation}
                    onChange={(e) =>
                      handleInputChange("contactInformation", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Contact information for questions or clarifications"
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
               (limitInfo && !limitInfo.canCreate) ? "Upgrade Required" : "Create SOP/SOG"}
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
