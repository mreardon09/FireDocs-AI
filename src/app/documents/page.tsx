"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Link from "next/link";
import { DOCUMENT_TYPES } from "@/lib/utils/constants";
import {
  Plus,
  AlertTriangle,
  Building2,
  ClipboardList,
  Mail,
  FileText,
} from "lucide-react";
import DeleteConfirmationModal from "@/components/DeleteConfirmationModal";

interface Document {
  id: string;
  title: string;
  document_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("updated_at");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    fetchDocuments();
  }, [filter, sortBy]);

  const fetchDocuments = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from("documents")
        .select("id, title, document_type, status, created_at, updated_at")
        .eq("user_id", user.id);

      if (filter !== "all") {
        if (
          filter === "draft" ||
          filter === "generated" ||
          filter === "completed"
        ) {
          query = query.eq("status", filter);
        } else {
          query = query.eq("document_type", filter);
        }
      }

      const { data, error } = await query.order(sortBy, { ascending: false });

      if (error) {
        console.error("Error fetching documents:", error);
      } else {
        setDocuments(data || []);
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (document: Document) => {
    setDocumentToDelete({ id: document.id, title: document.title });
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!documentToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("documents")
        .delete()
        .eq("id", documentToDelete.id);

      if (error) {
        console.error("Error deleting document:", error);
        alert("Error deleting document");
      } else {
        setDocuments(documents.filter((doc) => doc.id !== documentToDelete.id));
        setDeleteModalOpen(false);
        setDocumentToDelete(null);
      }
    } catch (error) {
      console.error("Error deleting document:", error);
      alert("Error deleting document");
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDocumentToDelete(null);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDocumentIcon = (documentType: string) => {
    const iconMap = {
      iap: AlertTriangle,
      "pre-incident": Building2,
      aar: ClipboardList,
      memo: Mail,
      "sop-sog": FileText,
    };

    const IconComponent =
      iconMap[documentType as keyof typeof iconMap] || FileText;
    return <IconComponent className="h-6 w-6 text-primary" />;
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

  const filterOptions = [
    { value: "all", label: "All Documents" },
    { value: "draft", label: "Drafts" },
    { value: "generated", label: "Generated" },
    { value: "completed", label: "Completed" },
    ...Object.entries(DOCUMENT_TYPES).map(([key, type]) => ({
      value: key,
      label: type.name,
    })),
  ];

  const sortOptions = [
    { value: "updated_at", label: "Last Updated" },
    { value: "created_at", label: "Date Created" },
    { value: "title", label: "Title" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl text-slate-700 font-outfit">Documents</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage all your fire department documents
            </p>
          </div>
        </div>

        {/* Filters and Sort */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 sm:space-x-4">
              <div className="flex items-center space-x-4">
                <div>
                  <label
                    htmlFor="filter"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Filter
                  </label>
                  <select
                    id="filter"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    {filterOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="sort"
                    className="block text-sm font-medium text-gray-700"
                  >
                    Sort by
                  </label>
                  <select
                    id="sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="text-sm text-gray-500">
                {documents.length} document{documents.length !== 1 ? "s" : ""}
              </div>
            </div>
          </div>
        </div>

        {/* Documents List */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-sm text-gray-500">
                  Loading documents...
                </p>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <FileText className="h-16 w-16 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No documents found
                </h3>
                <p className="text-gray-500 mb-6">
                  {filter === "all"
                    ? "Get started by creating your first document"
                    : `No documents match the current filter: ${
                        filterOptions.find((f) => f.value === filter)?.label
                      }`}
                </p>
                <div className="flex justify-center space-x-3">
                  {filter !== "all" && (
                    <button
                      onClick={() => setFilter("all")}
                      className="inline-flex items-center px-4 py-2 border border-primary/20 text-sm font-medium rounded-md text-primary bg-white hover:bg-primary/5"
                    >
                      Clear Filter
                    </button>
                  )}
                  <Link
                    href="/documents/create/iap"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90"
                  >
                    Create Document
                  </Link>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden">
                <ul className="divide-y divide-gray-200">
                  {documents.map((doc, index) => (
                    <li
                      key={doc.id}
                      className={`${
                        index === 0
                          ? "pt-0 pb-4"
                          : index === documents.length - 1
                          ? "pt-4 pb-0"
                          : "py-4"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            {getDocumentIcon(doc.document_type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {doc.title}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <p className="text-sm text-gray-500">
                                {DOCUMENT_TYPES[
                                  doc.document_type as keyof typeof DOCUMENT_TYPES
                                ]?.name || doc.document_type}
                              </p>
                              <span className="text-gray-300">•</span>
                              <p className="text-sm text-gray-500">
                                Updated {formatDate(doc.updated_at)}
                              </p>
                            </div>
                          </div>
                          <div className="flex-shrink-0">
                            {getStatusBadge(doc.status)}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Link
                            href={`/documents/${doc.id}`}
                            className="text-primary hover:text-primary/80 text-sm font-medium"
                          >
                            View
                          </Link>
                          <Link
                            href={`/documents/${doc.id}/edit`}
                            className="text-primary/70 hover:text-primary text-sm font-medium"
                          >
                            Edit
                          </Link>
                          <button
                            onClick={() => handleDeleteClick(doc)}
                            className="text-red-600 hover:text-red-500 text-sm font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <DeleteConfirmationModal
          isOpen={deleteModalOpen}
          onClose={closeDeleteModal}
          onConfirm={confirmDelete}
          title="Delete Document"
          itemName={documentToDelete?.title}
          loading={deleting}
        />
      </div>
    </DashboardLayout>
  );
}
