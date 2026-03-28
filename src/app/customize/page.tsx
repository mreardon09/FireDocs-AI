"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  Upload,
  Save,
  Eye,
  Palette,
  Type,
  Image as ImageIcon,
  X,
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";

interface BrandingSettings {
  departmentName: string;
  city: string;
  state: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  fontSize: string;
  headerLayout: "left" | "center" | "right";
  logoPosition: "left" | "center" | "right";
  showLogo: boolean;
  tagline?: string;
}

const FONT_OPTIONS = [
  { value: "Arial", label: "Arial" },
  { value: "Times New Roman", label: "Times New Roman" },
  { value: "Helvetica", label: "Helvetica" },
  { value: "Georgia", label: "Georgia" },
  { value: "Calibri", label: "Calibri" },
  { value: "system-ui", label: "System Default" },
];

const FONT_SIZE_OPTIONS = [
  { value: "12px", label: "Small (12px)" },
  { value: "14px", label: "Medium (14px)" },
  { value: "16px", label: "Large (16px)" },
  { value: "18px", label: "Extra Large (18px)" },
];

export default function CustomizePage() {
  const [settings, setSettings] = useState<BrandingSettings>({
    departmentName: "",
    city: "",
    state: "",
    primaryColor: "#DC2626", // Fire engine red
    secondaryColor: "#1E3A8A", // Navy blue
    fontFamily: "Arial",
    fontSize: "14px",
    headerLayout: "center",
    logoPosition: "left",
    showLogo: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const logoFileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    fetchBrandingSettings();
  }, []);

  const fetchBrandingSettings = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Auth error:", userError);
        toast.error("Authentication error. Please refresh and try again.");
        return;
      }

      if (!user) {
        router.push("/login");
        return;
      }

      // Check if user has existing branding settings
      const { data: existing, error: fetchError } = await supabase
        .from("branding_settings")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (fetchError) {
        console.error("Database fetch error:", fetchError);
        // If no row exists, that's fine - we'll use defaults
        if (fetchError.code !== "PGRST116") {
          // PGRST116 = no rows returned
          toast.error(`Database error: ${fetchError.message}`);
        }
        return;
      }

      if (existing) {
        console.log("Loaded branding settings:", existing);
        setSettings({
          departmentName: existing.department_name || "",
          city: existing.city || "",
          state: existing.state || "",
          logoUrl: existing.logo_url,
          primaryColor: existing.primary_color || "#DC2626",
          secondaryColor: existing.secondary_color || "#1E3A8A",
          fontFamily: existing.font_family || "Arial",
          fontSize: existing.font_size || "14px",
          headerLayout: existing.header_layout || "center",
          logoPosition: existing.logo_position || "left",
          showLogo: existing.show_logo ?? true,
          tagline: existing.tagline || "",
        });
      }
    } catch (error) {
      console.error("Error fetching branding settings:", error);
      toast.error("Failed to load branding settings. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    console.log("Starting file upload:", file.name, file.type, file.size);

    if (!file) {
      console.log("No file provided");
      return;
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please upload a valid image file (JPEG, PNG, or GIF)");
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("File size must be less than 2MB");
      return;
    }

    setUploading(true);
    try {
      console.log("Getting user...");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Error getting user:", userError);
        toast.error("Authentication error. Please refresh and try again.");
        return;
      }

      if (!user) {
        console.log("No user found");
        toast.error("Please log in to upload files");
        return;
      }

      console.log("User found:", user.id);

      // Create unique filename
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/logo_${Date.now()}.${fileExt}`;
      console.log("Upload filename:", fileName);

      // Upload to Supabase Storage (simplified - let's not worry about bucket creation for now)
      console.log("Uploading to storage...");
      const { data, error } = await supabase.storage
        .from("branding-assets")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (error) {
        console.error("Upload error:", error);
        toast.error(`Upload failed: ${error.message}`);
        return;
      }

      console.log("Upload successful:", data);

      // Get public URL
      console.log("Getting public URL...");
      const { data: urlData } = supabase.storage
        .from("branding-assets")
        .getPublicUrl(fileName);

      console.log("Public URL data:", urlData);

      if (urlData?.publicUrl) {
        console.log("Setting logo URL:", urlData.publicUrl);
        // Update settings
        setSettings((prev) => ({
          ...prev,
          logoUrl: urlData.publicUrl,
        }));

        toast.success("Logo uploaded successfully!");
      } else {
        console.error("No public URL received");
        toast.error("Error getting file URL");
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      toast.error(
        `Error uploading file: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.error("Auth error:", userError);
        toast.error("Authentication error. Please refresh and try again.");
        return;
      }

      if (!user) {
        toast.error("Please log in to save settings.");
        return;
      }

      console.log("Saving branding settings:", {
        user_id: user.id,
        department_name: settings.departmentName,
        city: settings.city,
        state: settings.state,
        logo_url: settings.logoUrl,
        primary_color: settings.primaryColor,
        secondary_color: settings.secondaryColor,
        font_family: settings.fontFamily,
        font_size: settings.fontSize,
        header_layout: settings.headerLayout,
        logo_position: settings.logoPosition,
        show_logo: settings.showLogo,
        tagline: settings.tagline,
      });

      // Try to update first, then insert if no rows were affected
      const updateData = {
        department_name: settings.departmentName,
        city: settings.city,
        state: settings.state,
        logo_url: settings.logoUrl,
        primary_color: settings.primaryColor,
        secondary_color: settings.secondaryColor,
        font_family: settings.fontFamily,
        font_size: settings.fontSize,
        header_layout: settings.headerLayout,
        logo_position: settings.logoPosition,
        show_logo: settings.showLogo,
        tagline: settings.tagline,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError, count } = await supabase
        .from("branding_settings")
        .update(updateData)
        .eq("user_id", user.id);

      if (updateError) {
        console.error("Update error:", updateError);
        toast.error(`Update error: ${updateError.message}`);
        return;
      }

      // If no rows were updated, insert a new record
      if (count === 0) {
        const { error: insertError } = await supabase
          .from("branding_settings")
          .insert({
            user_id: user.id,
            ...updateData,
          });

        if (insertError) {
          console.error("Insert error:", insertError);
          toast.error(`Insert error: ${insertError.message}`);
          return;
        }
      }

      toast.success("Branding settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error(
        `Save error: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const removeLogo = () => {
    setSettings((prev) => ({
      ...prev,
      logoUrl: undefined,
    }));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-700 font-outfit">
            Document Customization
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Customize your department's branding and document headers
          </p>
        </div>

        {/* Department Information */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 font-outfit">
              Department Information
            </h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Department Name
                </label>
                <input
                  type="text"
                  value={settings.departmentName}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      departmentName: e.target.value,
                    }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., Springfield Fire Department"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  City/Town
                </label>
                <input
                  type="text"
                  value={settings.city}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, city: e.target.value }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., Springfield"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={settings.state}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, state: e.target.value }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., MA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tagline (Optional)
                </label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      tagline: e.target.value,
                    }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  placeholder="e.g., Serving the Community Since 1950"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Department Logo Upload */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 font-outfit flex items-center">
              <ImageIcon className="h-5 w-5 mr-2" />
              Department Logo
            </h2>
          </div>
          <div className="p-6">
            <div className="max-w-md mx-auto">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Upload Logo
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={settings.showLogo}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        showLogo: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="ml-2 text-sm text-gray-600">
                    Show in documents
                  </span>
                </label>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
                {settings.logoUrl ? (
                  <div className="relative">
                    <Image
                      src={settings.logoUrl}
                      alt="Department Logo"
                      width={120}
                      height={120}
                      className="mx-auto object-contain"
                    />
                    <button
                      onClick={removeLogo}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-600">
                      Click to upload department logo
                    </p>
                    <p className="text-xs text-gray-500">
                      PNG, JPG, GIF up to 2MB
                    </p>
                  </div>
                )}

                <input
                  ref={logoFileRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif"
                  onChange={(e) =>
                    e.target.files?.[0] && handleFileUpload(e.target.files[0])
                  }
                  className="hidden"
                />

                <button
                  onClick={() => logoFileRef.current?.click()}
                  disabled={uploading}
                  className="mt-3 inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Uploading...
                    </>
                  ) : settings.logoUrl ? (
                    "Replace Logo"
                  ) : (
                    "Upload Logo"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Typography & Colors */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 font-outfit flex items-center">
              <Palette className="h-5 w-5 mr-2" />
              Typography & Colors
            </h2>
          </div>
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Primary Color (Headers)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={settings.primaryColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        primaryColor: e.target.value,
                      }))
                    }
                    className="h-10 w-16 border border-gray-300 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.primaryColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        primaryColor: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Secondary Color (Text)
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    value={settings.secondaryColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        secondaryColor: e.target.value,
                      }))
                    }
                    className="h-10 w-16 border border-gray-300 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.secondaryColor}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        secondaryColor: e.target.value,
                      }))
                    }
                    className="flex-1 rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Font Family
                </label>
                <select
                  value={settings.fontFamily}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      fontFamily: e.target.value,
                    }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font.value} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Font Size
                </label>
                <select
                  value={settings.fontSize}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      fontSize: e.target.value,
                    }))
                  }
                  className="block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:-outline-offset-2 focus:outline-primary sm:text-sm/6"
                >
                  {FONT_SIZE_OPTIONS.map((size) => (
                    <option key={size.value} value={size.value}>
                      {size.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Header Text Layout
                </label>
                <div className="space-y-2">
                  {[
                    { value: "left", label: "Left Aligned" },
                    { value: "center", label: "Center Aligned" },
                    { value: "right", label: "Right Aligned" },
                  ].map((layout) => (
                    <label key={layout.value} className="flex items-center">
                      <input
                        type="radio"
                        value={layout.value}
                        checked={settings.headerLayout === layout.value}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            headerLayout: e.target.value as any,
                          }))
                        }
                        className="text-primary focus:ring-primary"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        {layout.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Logo Position
                </label>
                <div className="space-y-2">
                  {[
                    { value: "left", label: "Left Side" },
                    { value: "center", label: "Center Above Text" },
                    { value: "right", label: "Right Side" },
                  ].map((position) => (
                    <label key={position.value} className="flex items-center">
                      <input
                        type="radio"
                        value={position.value}
                        checked={settings.logoPosition === position.value}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            logoPosition: e.target.value as any,
                          }))
                        }
                        className="text-primary focus:ring-primary"
                        disabled={!settings.showLogo}
                      />
                      <span
                        className={`ml-2 text-sm ${
                          !settings.showLogo ? "text-gray-400" : "text-gray-700"
                        }`}
                      >
                        {position.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Preview & Save */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 font-outfit">
              Preview & Save
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {/* Document Header Preview */}
              <div className="border border-gray-200 rounded-lg p-6 ">
                <div
                  style={{
                    fontFamily: settings.fontFamily,
                    fontSize: settings.fontSize,
                    color: settings.secondaryColor,
                  }}
                >
                  {/* Logo Position: Center Above Text */}
                  {settings.showLogo &&
                    settings.logoUrl &&
                    settings.logoPosition === "center" && (
                      <div className="flex justify-center mb-4">
                        <Image
                          src={settings.logoUrl}
                          alt="Logo"
                          width={60}
                          height={60}
                          className="object-contain"
                        />
                      </div>
                    )}

                  {/* Layout for Left/Right Logo Positions */}
                  {settings.logoPosition !== "center" ? (
                    <div className={`flex items-start ${
                      // Adjust spacing based on alignment combination
                      settings.logoPosition === "right" && settings.headerLayout === "right" 
                        ? "space-x-2 justify-end" // Tighter spacing when both right-aligned
                        : "space-x-4"
                    }`}>
                      {/* Logo on Left */}
                      {settings.showLogo && settings.logoUrl && settings.logoPosition === "left" && (
                        <div className="flex-shrink-0">
                          <Image
                            src={settings.logoUrl}
                            alt="Logo"
                            width={60}
                            height={60}
                            className="object-contain"
                          />
                        </div>
                      )}

                      {/* Department Information - with proper spacing and alignment */}
                      <div className={`${
                        // When both right-aligned, don't use flex-1 to reduce spacing
                        settings.logoPosition === "right" && settings.headerLayout === "right" 
                          ? "text-right" 
                          : `flex-1 ${
                              settings.headerLayout === "center" ? "text-center" :
                              settings.headerLayout === "right" ? "text-right" :
                              "text-left"
                            }`
                      }`}>
                        <h1
                          className="font-bold"
                          style={{ 
                            color: settings.primaryColor,
                            fontSize: `calc(${settings.fontSize} * 1.4)` // Scale title relative to base font size
                          }}
                        >
                          {settings.departmentName || "Your Department Name"}
                        </h1>
                        <p style={{ fontSize: settings.fontSize }}>
                          {settings.city && settings.state
                            ? `${settings.city}, ${settings.state}`
                            : "City, State"}
                        </p>
                        {settings.tagline && (
                          <p className="italic mt-1" style={{ fontSize: `calc(${settings.fontSize} * 0.85)` }}>
                            {settings.tagline}
                          </p>
                        )}
                      </div>

                      {/* Logo on Right */}
                      {settings.showLogo && settings.logoUrl && settings.logoPosition === "right" && (
                        <div className="flex-shrink-0">
                          <Image
                            src={settings.logoUrl}
                            alt="Logo"
                            width={60}
                            height={60}
                            className="object-contain"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Center Logo Position - Text below logo, centered */
                    <div className="text-center">
                      <h1
                        className="font-bold"
                        style={{ 
                          color: settings.primaryColor,
                          fontSize: `calc(${settings.fontSize} * 1.4)` // Scale title relative to base font size
                        }}
                      >
                        {settings.departmentName || "Your Department Name"}
                      </h1>
                      <p style={{ fontSize: settings.fontSize }}>
                        {settings.city && settings.state
                          ? `${settings.city}, ${settings.state}`
                          : "City, State"}
                      </p>
                      {settings.tagline && (
                        <p className="italic mt-1" style={{ fontSize: `calc(${settings.fontSize} * 0.85)` }}>
                          {settings.tagline}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">
                  This preview shows how your department header will appear on
                  documents
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? "Saving..." : "Save Settings"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
