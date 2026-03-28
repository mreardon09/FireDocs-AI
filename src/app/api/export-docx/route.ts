import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";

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
    const { documentId, content, title } = body;

    console.log("DOCX Export request body:", { documentId, content: content?.length || 0, title });
    console.log("User ID for branding lookup:", user.id);

    if (!documentId || !content || !title) {
      console.log("Missing required fields:", { documentId: !!documentId, content: !!content, title: !!title });
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify document ownership
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("id")
      .eq("id", documentId)
      .eq("user_id", user.id)
      .single();

    if (docError || !document) {
      return NextResponse.json(
        { error: "Document not found or access denied" },
        { status: 404 }
      );
    }

    // Fetch user's branding settings
    const { data: brandingSettings, error: brandingError } = await supabase
      .from("branding_settings")
      .select("*")
      .eq("user_id", user.id)
      .single();
    
    console.log("DOCX Export - Branding settings query result:", { brandingSettings, brandingError });

    // If no branding settings found, use defaults but log it
    if (brandingError && brandingError.code !== 'PGRST116') {
      console.error("Error fetching branding settings for DOCX:", brandingError);
    } else if (!brandingSettings) {
      console.log("No branding settings found for DOCX export - using defaults");
    } else {
      console.log("Found branding settings for DOCX:", {
        department_name: brandingSettings.department_name,
        city: brandingSettings.city,
        state: brandingSettings.state,
        tagline: brandingSettings.tagline,
        primary_color: brandingSettings.primary_color,
        secondary_color: brandingSettings.secondary_color,
        show_logo: brandingSettings.show_logo,
        logo_url: brandingSettings.logo_url
      });
    }

    // Debug: Force a test header to see if the DOCX generation is working at all
    console.log("About to create DOCX with branding settings:", !!brandingSettings);

    // Clean content to remove duplicate header information
    const cleanContent = (content: string) => {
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
        .replace(/^\n+/, '') // Remove leading newlines
        .trim(); // Remove leading/trailing whitespace

      return cleanedContent;
    };

    // Format content for DOCX with proper spacing and structure
    const formatContentForDocx = (content: string, documentTitle: string) => {
      if (!content) return [];
      
      const lines = content.split('\n');
      const formattedParagraphs = [];
      
      // Add custom header (always add some header, even if no branding settings)
      const departmentName = brandingSettings?.department_name || 'FIRE DEPARTMENT';
      const city = brandingSettings?.city || '';
      const state = brandingSettings?.state || '';
      const tagline = brandingSettings?.tagline || '';
      const primaryColor = brandingSettings?.primary_color?.replace('#', '') || 'DC2626';
      const secondaryColor = brandingSettings?.secondary_color?.replace('#', '') || '1E3A8A';
      
      console.log("DOCX formatting with values:", { departmentName, city, state, tagline, primaryColor, secondaryColor });
      console.log("Adding department header to DOCX:", departmentName.toUpperCase());
      
      // FORCE HEADER - Always add this regardless
      formattedParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: "★★★ " + departmentName.toUpperCase() + " ★★★",
              bold: true,
              size: 32, // 16pt
              color: primaryColor,
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        })
      );
      
      console.log("Added header paragraph, total paragraphs so far:", formattedParagraphs.length);
      
      // City, State
      if (city || state) {
        formattedParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: [city, state].filter(Boolean).join(", "),
                size: 24, // 12pt
                color: secondaryColor,
              }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
          })
        );
      }
      
      // Tagline
      if (tagline) {
        formattedParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: tagline,
                italics: true,
                size: 20, // 10pt
                color: secondaryColor,
              }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          })
        );
      }
      
      // Add separator line
      formattedParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
              color: primaryColor,
              size: 16,
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 },
        })
      );
      
      // Document title
      formattedParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: documentTitle,
              bold: true,
              size: 28, // 14pt
              color: primaryColor,
            }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
        })
      );
      
      // Process content lines
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) {
          // Add empty paragraph for spacing
          formattedParagraphs.push(new Paragraph({ children: [new TextRun("")], spacing: { after: 200 } }));
          continue;
        }
        
        // Check if this is a section header (ALL CAPS followed by colon)
        if (/^[A-Z\s]+:$/.test(line)) {
          formattedParagraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  bold: true,
                  size: 24, // 12pt
                  color: primaryColor,
                }),
              ],
              spacing: { before: 300, after: 200 },
            })
          );
        }
        // Regular content
        else {
          formattedParagraphs.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: line,
                  size: 22, // 11pt
                  color: secondaryColor,
                }),
              ],
              spacing: { after: 150 }, // 1.5 line spacing
            })
          );
        }
      }
      
      return formattedParagraphs;
    };

    // Clean the content to remove duplicate headers
    const cleanedContent = cleanContent(content);
    const paragraphs = formatContentForDocx(cleanedContent, title);

    console.log("Generated paragraphs for DOCX:", paragraphs.length, "total paragraphs");
    console.log("First few paragraphs:", paragraphs.slice(0, 5).map(p => p.constructor.name));

    // Create DOCX document
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: paragraphs,
        },
      ],
    });

    // Generate DOCX buffer
    const buffer = await Packer.toBuffer(doc);

    // Update document with DOCX URL (in a real app, you'd upload to storage)
    const { error: updateError } = await supabase
      .from("documents")
      .update({
        docx_url: `generated-${documentId}.docx`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", documentId);

    if (updateError) {
      console.error("Error updating document with DOCX URL:", updateError);
    }

    // Return DOCX
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${title}.docx"`,
      },
    });
  } catch (error) {
    console.error("Error in export-docx API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}