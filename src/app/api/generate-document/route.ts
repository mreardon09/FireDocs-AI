import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateDocument } from "@/lib/ai/openai";
import { incrementMonthlyUsage, checkDocumentLimit } from "@/lib/utils/documentLimits";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { documentId, documentType, formData } = body;

    if (!documentId || !documentType || !formData) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if user can create more documents
    const limitInfo = await checkDocumentLimit(user.id);
    if (!limitInfo.canCreate) {
      return NextResponse.json(
        { 
          error: "Document limit reached", 
          limitInfo,
          message: limitInfo.planType === "expired" 
            ? "Your trial period has expired. Please upgrade to continue creating documents."
            : `You've reached your monthly limit of ${limitInfo.limit} documents. Please upgrade to create more documents.`
        },
        { status: 403 }
      );
    }

    // Fetch user's branding settings
    const { data: brandingSettings } = await supabase
      .from("branding_settings")
      .select("*")
      .eq("user_id", user.id)
      .single();

    // Generate document content using AI
    const result = await generateDocument({
      documentType,
      formData,
      brandingSettings,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to generate document" },
        { status: 500 }
      );
    }

    // Update document in database
    const { error: updateError } = await supabase
      .from("documents")
      .update({
        generated_content: result.content,
        status: "generated",
        updated_at: new Date().toISOString(),
      })
      .eq("id", documentId)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Error updating document:", updateError);
      return NextResponse.json(
        { error: "Failed to save generated document" },
        { status: 500 }
      );
    }

    // Increment monthly usage count after successful generation
    try {
      await incrementMonthlyUsage(user.id);
    } catch (usageError) {
      console.error("Error incrementing monthly usage:", usageError);
      // Don't fail the request if usage tracking fails, but log it
    }

    return NextResponse.json({
      success: true,
      content: result.content,
    });
  } catch (error) {
    console.error("Error in generate-document API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
