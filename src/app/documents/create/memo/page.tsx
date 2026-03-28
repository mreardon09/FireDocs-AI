"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { checkDocumentLimit, shouldShowUpgradePrompt } from "@/lib/utils/documentLimits";
import DocumentPreviewModal from "@/components/DocumentPreviewModal";
import Link from "next/link";

interface MemoFormData {
  title: string;
  to: string;
  from: string;
  date: string;
  subject: string;
  priority: string;
  classification: string;
  purpose: string;
  background: string;
  keyPoints: string;
  actionRequired: string;
  deadline: string;
  responsibleParty: string;
  attachments: string;
  contactName: string;
  contactTitle: string;
  contactPhone: string;
  contactEmail: string;
}

export default function CreateMemoPage() {
  const [loading, setLoading] = useState(false);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [loadingLimit, setLoadingLimit] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<any>(null);
  const [formData, setFormData] = useState<MemoFormData>({
    title: "",
    to: "",
    from: "",
    date: new Date().toISOString().split("T")[0],
    subject: "",
    priority: "Routine",
    classification: "Internal",
    purpose: "",
    background: "",
    keyPoints: "",
    actionRequired: "",
    deadline: "",
    responsibleParty: "",
    attachments: "",
    contactName: "",
    contactTitle: "",
    contactPhone: "",
    contactEmail: "",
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

  const handleInputChange = (field: keyof MemoFormData, value: any) => {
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
          document_type: "memo",
          title: formData.title || `Memo - ${formData.subject || "Untitled"}`,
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
          documentType: "memo",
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

      console.log("Fetched updated document:", { updatedDoc, fetchError });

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
            Create Communication Memo
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create professional memos and communications for your fire
            department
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
                  placeholder="e.g., Memo - New Safety Procedures"
                />
              </div>
            </div>
          </div>

          {/* Header Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Memo Header
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  To
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.to}
                    onChange={(e) => handleInputChange("to", e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Recipients"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  From
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.from}
                    onChange={(e) => handleInputChange("from", e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Sender name and title"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Date
                </label>
                <div className="mt-3">
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange("date", e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Priority
                </label>
                <div className="mt-3">
                  <select
                    value={formData.priority}
                    onChange={(e) =>
                      handleInputChange("priority", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    <option value="Routine">Routine</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>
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
                    <option value="External">External</option>
                    <option value="Public">Public</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Subject
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) =>
                      handleInputChange("subject", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Brief subject line"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Memo Content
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
                    placeholder="State the purpose of this memo"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Background
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.background}
                    onChange={(e) =>
                      handleInputChange("background", e.target.value)
                    }
                    rows={4}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Provide relevant background information (optional)"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Key Points
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.keyPoints}
                    onChange={(e) =>
                      handleInputChange("keyPoints", e.target.value)
                    }
                    rows={5}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="List the main points or information to communicate"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Required */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Action Required (Optional)
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Action Description
                </label>
                <div className="mt-3">
                  <textarea
                    value={formData.actionRequired}
                    onChange={(e) =>
                      handleInputChange("actionRequired", e.target.value)
                    }
                    rows={3}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    placeholder="Describe any actions that need to be taken"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Deadline
                  </label>
                  <div className="mt-3">
                    <input
                      type="date"
                      value={formData.deadline}
                      onChange={(e) =>
                        handleInputChange("deadline", e.target.value)
                      }
                      className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Responsible Party
                  </label>
                  <div className="mt-3">
                    <input
                      type="text"
                      value={formData.responsibleParty}
                      onChange={(e) =>
                        handleInputChange("responsibleParty", e.target.value)
                      }
                      className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                      placeholder="Who is responsible for the action"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Attachments */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Additional Information
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Attachments
              </label>
              <div className="mt-3">
                <input
                  type="text"
                  value={formData.attachments}
                  onChange={(e) =>
                    handleInputChange("attachments", e.target.value)
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="List any attachments or references"
                />
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Contact Information
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Contact Name
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.contactName}
                    onChange={(e) =>
                      handleInputChange("contactName", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Title
                </label>
                <div className="mt-3">
                  <input
                    type="text"
                    value={formData.contactTitle}
                    onChange={(e) =>
                      handleInputChange("contactTitle", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Phone
                </label>
                <div className="mt-3">
                  <input
                    type="tel"
                    value={formData.contactPhone}
                    onChange={(e) =>
                      handleInputChange("contactPhone", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="mt-3">
                  <input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) =>
                      handleInputChange("contactEmail", e.target.value)
                    }
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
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
               (limitInfo && !limitInfo.canCreate) ? "Upgrade Required" : "Create Memo"}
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
