"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { DOCUMENT_TYPES } from "@/lib/utils/constants";
import { getIcon } from "@/lib/utils/icons";
import { Save, Wand2, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface Document {
  id: string;
  title: string;
  document_type: string;
  content: Record<string, any>;
  generated_content: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface DocumentEditPageProps {
  params: {
    id: string;
  };
}

export default function DocumentEditPage({ params }: DocumentEditPageProps) {
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState("");
  
  const [generatedContent, setGeneratedContent] = useState("");
  const [title, setTitle] = useState("");

  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    fetchDocument();
  }, [params.id]);

  const fetchDocument = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("id", params.id)
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Error fetching document:", error);
        setError("Document not found");
      } else {
        setDocument(data);
        setGeneratedContent(data.generated_content || "");
        setTitle(data.title || "");
      }
    } catch (error) {
      console.error("Error fetching document:", error);
      setError("Error loading document");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!document) return;

    setSaving(true);
    try {
      const response = await fetch("/api/update-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          title,
          generatedContent,
        }),
      });

      if (response.ok) {
        toast.success("Document updated successfully!");
        router.push(`/documents/${document.id}`);
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to save changes");
      }
    } catch (error) {
      console.error("Error saving document:", error);
      toast.error("Error saving changes");
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateContent = async () => {
    if (!document) return;

    setRegenerating(true);
    try {
      const response = await fetch("/api/generate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          documentType: document.document_type,
          formData: { ...document.content, title },
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setGeneratedContent(result.content);
        toast.success("Content regenerated successfully!");
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Failed to regenerate content");
      }
    } catch (error) {
      console.error("Error regenerating content:", error);
      toast.error("Error regenerating content");
    } finally {
      setRegenerating(false);
    }
  };



  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !document) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <div className="text-6xl mb-4">❌</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {error || "Document not found"}
          </h3>
          <button
            onClick={() => router.push("/documents")}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
          >
            Back to Documents
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const docType = DOCUMENT_TYPES[document.document_type as keyof typeof DOCUMENT_TYPES];
  const IconComponent = docType ? getIcon(docType.icon) : () => <span>📄</span>;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push(`/documents/${document.id}`)}
                className="flex items-center text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-5 w-5 mr-1" />
                Back to Document
              </button>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4 mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
          
          <div className="flex items-center space-x-4 mt-4">
            <div className="flex items-center justify-center w-12 h-12 bg-primary/10 rounded-lg">
              <IconComponent className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 font-outfit">
                Edit {docType?.name || document.document_type}
              </h1>
              <p className="text-sm text-gray-500">
                Edit the document title and generated content below
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8">
          {/* Document Title */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Document Title
            </h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
              placeholder="Enter document title..."
            />
          </div>

          {/* Generated Content */}
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-gray-900">
                Document Content
              </h2>
              <button
                onClick={handleRegenerateContent}
                disabled={regenerating}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                {regenerating ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4 mr-2" />
                    Regenerating...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Regenerate with AI
                  </>
                )}
              </button>
            </div>
            <textarea
              value={generatedContent}
              onChange={(e) => setGeneratedContent(e.target.value)}
              rows={25}
              className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6 font-mono text-sm"
              placeholder="Generated content will appear here..."
            />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
