import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import jsPDF from "jspdf";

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

    console.log("PDF Export request body:", { documentId, content: content?.length || 0, title });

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
    
    console.log("Branding settings query result:", { brandingSettings, brandingError });

    // Create PDF
    const pdf = new jsPDF();
    let yPosition = 20;

    // Map common fonts to PDF-compatible fonts
    const getPdfFont = (fontFamily: string) => {
      const font = fontFamily?.toLowerCase() || '';
      if (font.includes('times')) return 'times';
      if (font.includes('georgia')) return 'times';
      if (font.includes('arial')) return 'helvetica';
      if (font.includes('helvetica')) return 'helvetica';
      if (font.includes('calibri')) return 'helvetica';
      if (font.includes('system')) return 'helvetica';
      return 'helvetica'; // Default fallback
    };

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

    // Format content for PDF with proper spacing and structure
    const formatContentForPdf = (content: string) => {
      if (!content) return [];
      
      const lines = content.split('\n');
      const formattedLines = [];
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue; // Skip empty lines
        
        // Check if this is a section header (ALL CAPS followed by colon)
        if (/^[A-Z\s]+:$/.test(line)) {
          if (formattedLines.length > 0) formattedLines.push(''); // Add space before section
          formattedLines.push(line);
          formattedLines.push(''); // Add space after section header
        }
        // Check if this is a numbered or lettered list item
        else if (/^(\d+\.|[a-z]\.)/.test(line)) {
          formattedLines.push(line);
        }
        // Check if this is a bullet point
        else if (/^[•\-]/.test(line)) {
          formattedLines.push(line);
        }
        // Regular paragraph text
        else {
          formattedLines.push(line);
        }
      }
      
      return formattedLines;
    };

    // Add department header if branding exists
    console.log("About to process branding settings:", brandingSettings);
    if (brandingSettings) {
      const logoSize = 20; // Smaller logo size in PDF units
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 20;
      
      // Parse font size (remove 'px' and convert to number for PDF)
      const baseFontSize = parseInt(brandingSettings.font_size?.replace('px', '') || '12');
      const titleFontSize = Math.round(baseFontSize * 1.1); // Reduced scaling from 1.4 to 1.1
      
      const pdfFont = getPdfFont(brandingSettings.font_family || '');
      
      let logoImg = null;
      let logoFormat = 'PNG';
      
      // Load logo image if available
      if (brandingSettings.show_logo && brandingSettings.logo_url) {
        try {
          console.log('Loading logo for PDF:', brandingSettings.logo_url);
          const response = await fetch(brandingSettings.logo_url);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            const base64 = Buffer.from(arrayBuffer).toString('base64');
            
            // Determine image format from URL or content type
            const contentType = response.headers.get('content-type');
            if (contentType?.includes('jpeg') || contentType?.includes('jpg')) {
              logoFormat = 'JPEG';
            } else if (contentType?.includes('png')) {
              logoFormat = 'PNG';
            } else if (contentType?.includes('gif')) {
              logoFormat = 'GIF';
            }
            
            logoImg = `data:${contentType};base64,${base64}`;
            console.log('Logo loaded successfully for PDF');
          }
        } catch (error) {
          console.log('Could not load logo for PDF:', error);
        }
      }
      
      // Handle different layout configurations
      const headerLayout = brandingSettings.header_layout || 'center';
      const logoPosition = brandingSettings.logo_position || 'left';
      
      if (logoPosition === 'center') {
        // Center logo above text
        if (brandingSettings.show_logo && logoImg) {
          const logoX = (pageWidth - logoSize) / 2;
          pdf.addImage(logoImg, logoFormat, logoX, yPosition, logoSize, logoSize);
          yPosition += logoSize + 5;
        }
        
        // Center-aligned text
        pdf.setFont(pdfFont, 'bold');
        pdf.setFontSize(titleFontSize);
        if (brandingSettings.primary_color) {
          // Convert hex to RGB for jsPDF
          const r = parseInt(brandingSettings.primary_color.slice(1, 3), 16);
          const g = parseInt(brandingSettings.primary_color.slice(3, 5), 16);
          const b = parseInt(brandingSettings.primary_color.slice(5, 7), 16);
          pdf.setTextColor(r, g, b);
        }
        
        if (brandingSettings.department_name) {
          pdf.text(brandingSettings.department_name.toUpperCase(), pageWidth / 2, yPosition, { align: 'center' });
          yPosition += 8;
        }
        
        // Reset color for other text
        if (brandingSettings.secondary_color) {
          const r = parseInt(brandingSettings.secondary_color.slice(1, 3), 16);
          const g = parseInt(brandingSettings.secondary_color.slice(3, 5), 16);
          const b = parseInt(brandingSettings.secondary_color.slice(5, 7), 16);
          pdf.setTextColor(r, g, b);
        } else {
          pdf.setTextColor(0, 0, 0);
        }
        
        pdf.setFont(pdfFont, 'normal');
        pdf.setFontSize(baseFontSize);
        
        if (brandingSettings.city || brandingSettings.state) {
          const location = [brandingSettings.city, brandingSettings.state]
            .filter(Boolean)
            .join(", ");
          pdf.text(location, pageWidth / 2, yPosition, { align: 'center' });
          yPosition += 6;
        }
        
        if (brandingSettings.tagline) {
          pdf.setFontSize(Math.round(baseFontSize * 0.85));
          pdf.setFont(pdfFont, 'italic');
          pdf.text(brandingSettings.tagline, pageWidth / 2, yPosition, { align: 'center' });
          yPosition += 6;
        }
      } else {
        // Side-by-side layout (left or right logo)
        let textStartX = margin;
        let textAlign: 'left' | 'center' | 'right' = 'left';
        
        if (logoPosition === 'left' && brandingSettings.show_logo && logoImg) {
          textStartX = margin + logoSize + 10; // Space for logo + gap
        }
        
        // Determine text alignment and position
        if (headerLayout === 'center') {
          textAlign = 'center';
          textStartX = pageWidth / 2;
        } else if (headerLayout === 'right') {
          textAlign = 'right';
          textStartX = pageWidth - margin;
          if (logoPosition === 'right' && brandingSettings.show_logo && logoImg) {
            textStartX -= logoSize + 10; // Make room for right-aligned logo
          }
        }
        
        // Department name
        pdf.setFont(pdfFont, 'bold');
        pdf.setFontSize(titleFontSize);
        if (brandingSettings.primary_color) {
          const r = parseInt(brandingSettings.primary_color.slice(1, 3), 16);
          const g = parseInt(brandingSettings.primary_color.slice(3, 5), 16);
          const b = parseInt(brandingSettings.primary_color.slice(5, 7), 16);
          pdf.setTextColor(r, g, b);
        }
        
        if (brandingSettings.department_name) {
          pdf.text(brandingSettings.department_name.toUpperCase(), textStartX, yPosition, { align: textAlign });
          yPosition += 8;
        }
        
        // Reset color and font for other text
        if (brandingSettings.secondary_color) {
          const r = parseInt(brandingSettings.secondary_color.slice(1, 3), 16);
          const g = parseInt(brandingSettings.secondary_color.slice(3, 5), 16);
          const b = parseInt(brandingSettings.secondary_color.slice(5, 7), 16);
          pdf.setTextColor(r, g, b);
        } else {
          pdf.setTextColor(0, 0, 0);
        }
        
        pdf.setFont(pdfFont, 'normal');
        pdf.setFontSize(baseFontSize);
        
        if (brandingSettings.city || brandingSettings.state) {
          const location = [brandingSettings.city, brandingSettings.state]
            .filter(Boolean)
            .join(", ");
          pdf.text(location, textStartX, yPosition, { align: textAlign });
          yPosition += 6;
        }
        
        if (brandingSettings.tagline) {
          pdf.setFontSize(Math.round(baseFontSize * 0.85));
          pdf.setFont(pdfFont, 'italic');
          pdf.text(brandingSettings.tagline, textStartX, yPosition, { align: textAlign });
          yPosition += 6;
        }
        
        // Add logo images for side layouts
        if (brandingSettings.show_logo && logoImg) {
          const textHeight = 25; // Approximate height of text block for vertical centering
          const logoY = yPosition - textHeight + (textHeight - logoSize) / 2;
          
          if (logoPosition === 'left') {
            pdf.addImage(logoImg, logoFormat, margin, logoY, logoSize, logoSize);
          } else if (logoPosition === 'right') {
            const logoX = pageWidth - margin - logoSize;
            pdf.addImage(logoImg, logoFormat, logoX, logoY, logoSize, logoSize);
          }
        }
      }
      
      // Reset text color to default for document content
      pdf.setTextColor(0, 0, 0);
      
      // Add separator line
      yPosition += 5;
      if (brandingSettings.primary_color) {
        const r = parseInt(brandingSettings.primary_color.slice(1, 3), 16);
        const g = parseInt(brandingSettings.primary_color.slice(3, 5), 16);
        const b = parseInt(brandingSettings.primary_color.slice(5, 7), 16);
        pdf.setDrawColor(r, g, b);
      }
      pdf.line(margin, yPosition, pageWidth - margin, yPosition);
      pdf.setDrawColor(0, 0, 0); // Reset line color
      yPosition += 10;
    }

    // Set font and title using user settings
    const documentFontSize = brandingSettings ? parseInt(brandingSettings.font_size?.replace('px', '') || '12') : 12;
    const documentFont = brandingSettings ? getPdfFont(brandingSettings.font_family || '') : 'helvetica';
    const pageWidth = pdf.internal.pageSize.getWidth();
    
    // Clean the content to remove duplicate headers
    const cleanedContent = cleanContent(content);
    const formattedLines = formatContentForPdf(cleanedContent);
    
    // Apply user's font family and colors for title
    pdf.setFont(documentFont, 'bold');
    pdf.setFontSize(Math.round(documentFontSize * 1.2)); // Scale title slightly larger than content
    
    // Set title color to user's primary color
    if (brandingSettings?.primary_color) {
      const r = parseInt(brandingSettings.primary_color.slice(1, 3), 16);
      const g = parseInt(brandingSettings.primary_color.slice(3, 5), 16);
      const b = parseInt(brandingSettings.primary_color.slice(5, 7), 16);
      pdf.setTextColor(r, g, b);
    }
    
    // Center the document title
    pdf.text(title, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    // Add content with user's font settings and proper formatting
    const bodyFontSize = Math.round(documentFontSize * 0.8);
    const margin = 20;
    const lineHeight = bodyFontSize * 1.05; // 1.05 line spacing
    
    // Set content color to user's secondary color  
    if (brandingSettings?.secondary_color) {
      const r = parseInt(brandingSettings.secondary_color.slice(1, 3), 16);
      const g = parseInt(brandingSettings.secondary_color.slice(3, 5), 16);
      const b = parseInt(brandingSettings.secondary_color.slice(5, 7), 16);
      pdf.setTextColor(r, g, b);
    } else {
      pdf.setTextColor(0, 0, 0); // Default black
    }
    
    // Process each formatted line with appropriate styling
    const pageHeight = pdf.internal.pageSize.getHeight();
    const bottomMargin = 30; // Leave some space at bottom
    
    for (const line of formattedLines) {
      if (!line) {
        // Empty line for spacing
        yPosition += lineHeight * 0.5;
        
        // Check if we need a new page
        if (yPosition > pageHeight - bottomMargin) {
          pdf.addPage();
          yPosition = 20; // Reset to top margin
        }
        continue;
      }
      
      // Check if this is a section header (ALL CAPS followed by colon)
      if (/^[A-Z\s]+:$/.test(line)) {
        pdf.setFont(documentFont, 'bold');
        pdf.setFontSize(Math.round(bodyFontSize * 1.1)); // Slightly larger for headers
        const wrappedLines = pdf.splitTextToSize(line, 170);
        for (const wrappedLine of wrappedLines) {
          // Check if we need a new page before adding text
          if (yPosition > pageHeight - bottomMargin) {
            pdf.addPage();
            yPosition = 20; // Reset to top margin
          }
          pdf.text(wrappedLine, margin, yPosition);
          yPosition += lineHeight;
        }
        pdf.setFont(documentFont, 'normal'); // Reset to normal
        pdf.setFontSize(bodyFontSize);
      }
      // Regular content
      else {
        pdf.setFont(documentFont, 'normal');
        pdf.setFontSize(bodyFontSize);
        const wrappedLines = pdf.splitTextToSize(line, 170);
        for (const wrappedLine of wrappedLines) {
          // Check if we need a new page before adding text
          if (yPosition > pageHeight - bottomMargin) {
            pdf.addPage();
            yPosition = 20; // Reset to top margin
          }
          pdf.text(wrappedLine, margin, yPosition);
          yPosition += lineHeight;
        }
      }
    }

    // Generate PDF buffer
    const pdfBuffer = Buffer.from(pdf.output("arraybuffer"));

    // Update document with PDF URL (in a real app, you'd upload to storage)
    const { error: updateError } = await supabase
      .from("documents")
      .update({
        pdf_url: `generated-${documentId}.pdf`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", documentId);

    if (updateError) {
      console.error("Error updating document with PDF URL:", updateError);
    }

    // Return PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${title}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error in export-pdf API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
