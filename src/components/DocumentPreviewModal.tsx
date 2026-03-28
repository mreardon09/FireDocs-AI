"use client";

import { useState, Fragment, useEffect } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { X, Edit, Save, Download, Wand2, FileText, ChevronDown, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";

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

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: {
    id: string;
    title: string;
    document_type: string;
    generated_content: string;
  };
  onSave?: (content: string) => void;
  onNavigateToDocument?: () => void;
}

export default function DocumentPreviewModal({
  isOpen,
  onClose,
  document,
  onSave,
  onNavigateToDocument,
}: DocumentPreviewModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(document.generated_content);
  const [saving, setSaving] = useState(false);
  const [brandingSettings, setBrandingSettings] = useState<BrandingSettings | null>(null);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [exportingDOCX, setExportingDOCX] = useState(false);
  const supabase = createClient();

  useEffect(() => {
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

    if (isOpen) {
      fetchBrandingSettings();
    }
  }, [isOpen, supabase]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showExportDropdown) {
        setShowExportDropdown(false);
      }
    };

    if (showExportDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showExportDropdown]);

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
    // Always show some header, even if no branding settings
    const hasSettings = brandingSettings !== null;

    const headerLayout = brandingSettings?.header_layout || 'center';
    const logoPosition = brandingSettings?.logo_position || 'left';
    const primaryColor = brandingSettings?.primary_color || '#DC2626';
    const secondaryColor = brandingSettings?.secondary_color || '#1E3A8A';
    const fontFamily = brandingSettings?.font_family || 'Arial';
    const fontSize = brandingSettings?.font_size || '12px'; // Smaller size
    
    // Show default header if no settings
    const departmentName = brandingSettings?.department_name || 'FIRE DEPARTMENT';
    const city = brandingSettings?.city || '';
    const state = brandingSettings?.state || '';
    const tagline = brandingSettings?.tagline || '';
    const logoUrl = brandingSettings?.logo_url;
    const showLogo = brandingSettings?.show_logo ?? false;

    return (
      <div 
        className="border-b-2 pb-3 mb-4" // Reduced padding and margin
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

  const handleSave = async () => {
    if (!onSave) return;
    
    setSaving(true);
    try {
      // Update document in database
      const { error } = await supabase
        .from("documents")
        .update({ 
          generated_content: editedContent,
          updated_at: new Date().toISOString()
        })
        .eq("id", document.id);

      if (error) {
        console.error("Error saving document:", error);
        alert("Error saving document. Please try again.");
        return;
      }

      onSave(editedContent);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving document:", error);
      alert("Error saving document. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = async () => {
    setExportingPDF(true);
    try {
      const response = await fetch("/api/export-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          content: document.generated_content || "",
          title: document.title || "Untitled Document",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to export PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${document.title || 'document'}.pdf`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setShowExportDropdown(false);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Error exporting PDF. Please try again.");
    } finally {
      setExportingPDF(false);
    }
  };

  const handleExportDOCX = async () => {
    setExportingDOCX(true);
    try {
      const response = await fetch("/api/export-docx", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          content: document.generated_content || "",
          title: document.title || "Untitled Document",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to export DOCX");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${document.title || 'document'}.docx`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setShowExportDropdown(false);
    } catch (error) {
      console.error("Error exporting DOCX:", error);
      alert("Error exporting DOCX. Please try again.");
    } finally {
      setExportingDOCX(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-6xl transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div className="flex items-center space-x-3">
                    <Wand2 className="h-6 w-6 text-primary" />
                    <div>
                      <Dialog.Title
                        as="h3"
                        className="text-lg font-medium leading-6 text-gray-900 font-outfit"
                      >
                        {document.title}
                      </Dialog.Title>
                      <p className="text-sm text-gray-500">
                        AI-Generated {document.document_type.toUpperCase()} Document
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {!isEditing ? (
                      <>
                        <button
                          onClick={() => setIsEditing(true)}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </button>
                        <div className="relative">
                          <button
                            onClick={() => {
                              console.log("Export dropdown button clicked! Current state:", showExportDropdown);
                              setShowExportDropdown(!showExportDropdown);
                            }}
                            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Export
                            <ChevronDown className="h-4 w-4 ml-1" />
                          </button>
                          
                          {showExportDropdown && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-10">
                              <div className="py-1">
                                <button
                                  onClick={handleExportPDF}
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
                                  onClick={handleExportDOCX}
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
                      </>
                    ) : (
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {saving ? "Saving..." : "Save Changes"}
                      </button>
                    )}
                    
                    <button
                      onClick={onClose}
                      className="rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Document Content
                        </label>
                        <textarea
                          value={editedContent}
                          onChange={(e) => setEditedContent(e.target.value)}
                          rows={30}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm font-mono"
                          placeholder="Document content..."
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="prose max-w-none">
                      {/* Custom Department Header */}
                      {renderCustomHeader()}
                      
                      {/* Document Title */}
                      <div className="text-center mb-6">
                        <h2 
                          className="text-xl font-bold"
                          style={{ 
                            color: brandingSettings?.primary_color || '#1f2937',
                            fontFamily: brandingSettings?.font_family || 'system-ui'
                          }}
                        >
                          {document.title}
                        </h2>
                      </div>
                      
                      {/* Document Content */}
                      {document.generated_content ? (
                        <div 
                          className="document-content text-sm leading-relaxed"
                          style={{
                            fontFamily: brandingSettings?.font_family || 'system-ui, -apple-system, sans-serif',
                            fontSize: brandingSettings?.font_size || '14px',
                            color: brandingSettings?.secondary_color || '#374151'
                          }}
                          dangerouslySetInnerHTML={{ 
                            __html: formatContent(document.generated_content) 
                          }}
                        />
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          <p>No document content available.</p>
                          <p className="text-sm mt-2">
                            Debug info: Title: "{document.title}", Content length: {document.generated_content?.length || 0}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
                  <div className="text-sm text-gray-500">
                    Document created with AI assistance
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={onClose}
                      className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                    >
                      Close Preview
                    </button>
                    {onNavigateToDocument && (
                      <button
                        onClick={onNavigateToDocument}
                        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                      >
                        Go to Document
                      </button>
                    )}
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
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
      </Dialog>
    </Transition>
  );
}