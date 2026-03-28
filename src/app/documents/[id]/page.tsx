"use client";

import { useState, useEffect, use } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { DOCUMENT_TYPES } from "@/lib/utils/constants";
import { getIcon } from "@/lib/utils/icons";
import { Download, Loader2, Wand2, FileText, ChevronDown } from "lucide-react";
import Image from "next/image";

interface Document {
  id: string;
  title: string;
  document_type: string;
  content: Record<string, unknown>;
  generated_content: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface DocumentViewPageProps {
  params: Promise<{
    id: string;
  }>;
}

interface BrandingSettings {
  department_name?: string;
  city?: string;
  state?: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  font_family?: string;
  font_size?: string;
  header_layout?: 'left' | 'center' | 'right';
  logo_position?: 'left' | 'center' | 'right';
  show_logo?: boolean;
  tagline?: string;
}

export default function DocumentViewPage({ params }: DocumentViewPageProps) {
  const resolvedParams = use(params);
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [brandingSettings, setBrandingSettings] = useState<BrandingSettings | null>(null);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [exportingDOCX, setExportingDOCX] = useState(false);
  const router = useRouter();
  const supabase = createClient();


  useEffect(() => {
    fetchDocument();
    fetchBrandingSettings();
  }, [resolvedParams.id]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      // Don't close if clicking on the export button or dropdown itself
      if (target.closest('.export-dropdown-container')) {
        return;
      }
      if (showExportDropdown) {
        setShowExportDropdown(false);
      }
    };

    if (showExportDropdown) {
      // Add a small delay to prevent immediate closing
      setTimeout(() => {
        window.document.addEventListener('mousedown', handleClickOutside);
      }, 100);
      return () => window.document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showExportDropdown]);

  const fetchBrandingSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("branding_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (data) {
        setBrandingSettings(data);
      }
    } catch (error) {
      console.error("Error fetching branding settings:", error);
    }
  };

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
        .eq("id", resolvedParams.id)
        .eq("user_id", user.id)
        .single();

      if (error) {
        console.error("Error fetching document:", error);
        setError("Document not found");
      } else {
        setDocument(data);
      }
    } catch (error) {
      console.error("Error fetching document:", error);
      setError("Error loading document");
    } finally {
      setLoading(false);
    }
  };

  const generateContent = async () => {
    if (!document) return;

    setGenerating(true);
    try {
      const response = await fetch("/api/generate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          documentType: document.document_type,
          formData: document.content,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setDocument((prev) =>
          prev
            ? {
                ...prev,
                generated_content: result.content,
                status: "generated",
              }
            : null
        );
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to generate content");
      }
    } catch (error) {
      console.error("Error generating content:", error);
      setError("Error generating content");
    } finally {
      setGenerating(false);
    }
  };

  const exportToPDF = async () => {
    if (!document?.generated_content) {
      return;
    }

    setExportingPDF(true);
    try {
      const response = await fetch("/api/export-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          content: document.generated_content,
          title: document.title,
        }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = window.document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = `${document.title}.pdf`;
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        setShowExportDropdown(false);
      } else {
        setError("Failed to export PDF");
      }
    } catch (error) {
      console.error("Error exporting PDF:", error);
      setError("Error exporting PDF");
    } finally {
      setExportingPDF(false);
    }
  };

  const exportToDOCX = async () => {
    if (!document?.generated_content) {
      return;
    }

    setExportingDOCX(true);
    try {
      const response = await fetch("/api/export-docx", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          content: document.generated_content,
          title: document.title,
        }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = window.document.createElement("a");
        a.style.display = "none";
        a.href = url;
        a.download = `${document.title}.docx`;
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        setShowExportDropdown(false);
      } else {
        setError("Failed to export DOCX");
      }
    } catch (error) {
      console.error("Error exporting DOCX:", error);
      setError("Error exporting DOCX");
    } finally {
      setExportingDOCX(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatContent = (content: string) => {
    if (!content) return "";

    // Remove any duplicate department header info that might be in the AI-generated content
    let cleanedContent = content;
    
    // Remove lines that look like department headers to avoid duplication
    cleanedContent = cleanedContent
      .replace(/^[A-Z\s]+FIRE DEPARTMENT\s*$/gm, '')
      .replace(/^[A-Z\s]+DEPARTMENT\s*$/gm, '')
      .replace(/^[A-Za-z\s]+,\s*[A-Z]{2}\s*$/gm, '') // Remove "City, State" lines
      .replace(/^Serving.*since.*$/gmi, '') // Remove taglines
      .replace(/^={3,}.*$/gm, '') // Remove separator lines
      .replace(/^\s*$/gm, '') // Remove empty lines
      .replace(/^\n+/, ''); // Remove leading newlines

    // Remove duplicate document title if it appears at the beginning of the content
    if (document?.title) {
      const titlePattern = new RegExp(`^\\s*${document.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'gmi');
      cleanedContent = cleanedContent.replace(titlePattern, '');
      
      // Also remove common memo header patterns that might duplicate the title
      cleanedContent = cleanedContent
        .replace(/^MEMORANDUM\s*$/gmi, '')
        .replace(/^MEMO\s*$/gmi, '')
        .replace(/^Subject:\s*.*$/gmi, '') // Remove subject lines that duplicate title
        .replace(/^\s*$\n/gm, ''); // Clean up empty lines left behind
    }

    // Convert markdown-style formatting to HTML-like structure for better display
    return cleanedContent
      // Convert numbered lists (1. 2. 3.) to proper formatting
      .replace(/^(\d+)\.\s+(.+)$/gm, '<div class="numbered-list">$1. $2</div>')
      // Convert lettered lists (a. b. c.) to proper formatting  
      .replace(/^([a-z])\.\s+(.+)$/gm, '<div class="lettered-list">$1. $2</div>')
      // Convert bullet points (• or -) to proper formatting
      .replace(/^[•\-]\s+(.+)$/gm, '<div class="bullet-list">• $1</div>')
      // Convert section headers (ALL CAPS followed by colon)
      .replace(/^([A-Z\s]+):$/gm, '<div class="section-header">$1:</div>')
      // Convert sub-sections (Title Case followed by colon)
      .replace(/^([A-Z][a-zA-Z\s]+):$/gm, '<div class="sub-header">$1:</div>')
      // Convert line breaks to proper spacing
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');
  };

  const renderCustomHeader = () => {
    const headerLayout = brandingSettings?.header_layout || 'center';
    const logoPosition = brandingSettings?.logo_position || 'left';
    const primaryColor = brandingSettings?.primary_color || '#DC2626';
    const secondaryColor = brandingSettings?.secondary_color || '#1E3A8A';
    const fontFamily = brandingSettings?.font_family || 'Arial';
    const fontSize = brandingSettings?.font_size || '12px'; // Smaller for document view
    
    // Show default header if no settings
    const departmentName = brandingSettings?.department_name || 'FIRE DEPARTMENT';
    const city = brandingSettings?.city || '';
    const state = brandingSettings?.state || '';
    const tagline = brandingSettings?.tagline || '';
    const logoUrl = brandingSettings?.logo_url;
    const showLogo = brandingSettings?.show_logo ?? false;

    return (
      <div 
        className="border-b-2 pb-3 mb-4" // Reduced padding
        style={{ 
          borderColor: primaryColor,
          fontFamily: fontFamily,
          fontSize: fontSize,
          color: secondaryColor 
        }}
      >
        {/* Center logo above text layout */}
        {logoPosition === 'center' && (
          <div className="text-center">
            {showLogo && logoUrl && (
              <div className="flex justify-center mb-2"> {/* Reduced margin */}
                <Image
                  src={logoUrl}
                  alt="Department Logo"
                  width={40} // Smaller logo
                  height={40}
                  className="object-contain"
                />
              </div>
            )}
            <h1 
              className="font-bold text-lg mb-1" // Smaller text and margin
              style={{ color: primaryColor, fontSize: `calc(${fontSize} * 1.2)` }}
            >
              {departmentName.toUpperCase()}
            </h1>
            {(city || state) && (
              <p className="mb-1 text-sm">
                {[city, state].filter(Boolean).join(", ")}
              </p>
            )}
            {tagline && (
              <p className="italic text-xs" style={{ fontSize: `calc(${fontSize} * 0.8)` }}>
                {tagline}
              </p>
            )}
          </div>
        )}

        {/* Side-by-side layouts */}
        {logoPosition !== 'center' && (
          <div className={`flex items-start ${
            logoPosition === 'right' && headerLayout === 'right' 
              ? 'space-x-2 justify-end' 
              : 'space-x-3' // Reduced spacing
          }`}>
            {/* Left logo */}
            {logoPosition === 'left' && showLogo && logoUrl && (
              <div className="flex-shrink-0">
                <Image
                  src={logoUrl}
                  alt="Department Logo"
                  width={40} // Smaller logo
                  height={40}
                  className="object-contain"
                />
              </div>
            )}

            {/* Department text */}
            <div className={`${
              logoPosition === 'right' && headerLayout === 'right' 
                ? 'text-right' 
                : `flex-1 ${
                    headerLayout === 'center' ? 'text-center' :
                    headerLayout === 'right' ? 'text-right' :
                    'text-left'
                  }`
            }`}>
              <h1 
                className="font-bold text-lg mb-1" // Smaller text and margin
                style={{ color: primaryColor, fontSize: `calc(${fontSize} * 1.2)` }}
              >
                {departmentName.toUpperCase()}
              </h1>
              {(city || state) && (
                <p className="mb-1 text-sm">
                  {[city, state].filter(Boolean).join(", ")}
                </p>
              )}
              {tagline && (
                <p className="italic text-xs" style={{ fontSize: `calc(${fontSize} * 0.8)` }}>
                  {tagline}
                </p>
              )}
            </div>

            {/* Right logo */}
            {logoPosition === 'right' && showLogo && logoUrl && (
              <div className="flex-shrink-0">
                <Image
                  src={logoUrl}
                  alt="Department Logo"
                  width={40} // Smaller logo
                  height={40}
                  className="object-contain"
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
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

  const docType =
    DOCUMENT_TYPES[document.document_type as keyof typeof DOCUMENT_TYPES];
  
  const IconComponent = docType ? getIcon(docType.icon) : () => <span>📄</span>;

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-12 h-12 bg-primary/10 rounded-lg">
                <IconComponent className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 font-outfit">
                  {document.title}
                </h1>
                <div className="flex items-center space-x-4 mt-1">
                  <p className="text-sm text-gray-500">
                    {docType?.name || document.document_type}
                  </p>
                  <span className="text-gray-300">•</span>
                  <p className="text-sm text-gray-500">
                    Created {formatDate(document.created_at)}
                  </p>
                  <span className="text-gray-300">•</span>
                  {getStatusBadge(document.status)}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {document.generated_content && (
                <div className="relative export-dropdown-container">
                  <button
                    onClick={() => setShowExportDropdown(!showExportDropdown)}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export
                    <ChevronDown className="h-4 w-4 ml-1" />
                  </button>
                  
                  {showExportDropdown && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-10">
                      <div className="py-1">
                        <button
                          onClick={exportToPDF}
                          disabled={exportingPDF}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {exportingPDF ? (
                            <Loader2 className="h-4 w-4 mr-3 text-red-500 animate-spin" />
                          ) : (
                            <FileText className="h-4 w-4 mr-3 text-red-500" />
                          )}
                          {exportingPDF ? "Exporting PDF..." : "Export as PDF"}
                        </button>
                        <button
                          onClick={exportToDOCX}
                          disabled={exportingDOCX}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {exportingDOCX ? (
                            <Loader2 className="h-4 w-4 mr-3 text-blue-500 animate-spin" />
                          ) : (
                            <FileText className="h-4 w-4 mr-3 text-blue-500" />
                          )}
                          {exportingDOCX ? "Exporting DOCX..." : "Export as DOCX"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <button
                onClick={() => router.push(`/documents/${document.id}/edit`)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                Edit
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white shadow rounded-lg p-8">
          {document.generated_content ? (
            <div className="prose max-w-none">
              {/* Custom Department Header */}
              {renderCustomHeader()}
              
              {/* Document Title */}
              <div className="text-center mb-4"> {/* Reduced margin */}
                <h2 
                  className="text-lg font-bold" // Smaller text
                  style={{ 
                    color: brandingSettings?.primary_color || '#1f2937',
                    fontFamily: brandingSettings?.font_family || 'system-ui'
                  }}
                >
                  {document.title}
                </h2>
              </div>
              
              {/* Document Content */}
              <div 
                className="document-content text-sm leading-relaxed"
                style={{
                  fontFamily: brandingSettings?.font_family || 'system-ui, -apple-system, sans-serif',
                  fontSize: brandingSettings?.font_size || '12px',
                  color: brandingSettings?.secondary_color || '#374151'
                }}
                dangerouslySetInnerHTML={{ 
                  __html: formatContent(document.generated_content) 
                }}
              />
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="text-6xl mb-6">🤖</div>
              <h3 className="text-xl font-medium text-gray-900 mb-4 font-outfit">
                AI Content Not Generated
              </h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                This document hasn't been generated yet. Click the button below to create professional content using AI.
              </p>
              <button
                onClick={generateContent}
                disabled={generating}
                className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" />
                    Generating Document...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-5 w-5 mr-2" />
                    Generate with AI
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .document-content .numbered-list {
          margin-left: 0;
          margin-bottom: 0.25rem;
          font-weight: 500;
        }
        
        .document-content .lettered-list {
          margin-left: 1.5rem;
          margin-bottom: 0.25rem;
        }
        
        .document-content .bullet-list {
          margin-left: 1rem;
          margin-bottom: 0.25rem;
        }
        
        .document-content .section-header {
          font-weight: 700;
          font-size: 1.1rem;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          color: #1f2937;
          text-transform: uppercase;
          letter-spacing: 0.025em;
        }
        
        .document-content .sub-header {
          font-weight: 600;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
          color: #374151;
        }
      `}</style>
    </DashboardLayout>
  );
}
