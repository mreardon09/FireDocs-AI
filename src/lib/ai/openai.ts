import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface DocumentGenerationRequest {
  documentType: "iap" | "pre-incident" | "aar" | "memo" | "sop-sog";
  formData: Record<string, any>;
  brandingSettings?: Record<string, any>;
}

export interface DocumentGenerationResponse {
  content: string;
  success: boolean;
  error?: string;
}

// Fire Department SOP/SOG Writing Style Rules
const FIRE_DEPT_WRITING_RULES = `
FIRE DEPARTMENT WRITING STYLE RULES:

Document Structure:
Always structure documents with fixed, numbered sections where applicable:
1) Purpose 2) Scope 3) Authority/References 4) Definitions 5) Roles & Responsibilities 
6) Procedures 7) Resources & Equipment 8) Forms & Checklists 9) Training Requirements 10) Revision Log

Voice and Grammar:
• Use active voice and imperative sentences ("The Officer shall...", "Engine 1 will...")
• "Shall" = mandatory, "should" = recommended, "may" = optional
• Keep sentences short; one main idea per sentence
• Use present tense for procedures

Lists and Hierarchy:
• Use numbered lists for main sections (1. 2. 3.)
• Use lettered lists for sub-sections (a. b. c.)
• Use bullet points (•) for detailed items
• Indent sub-items appropriately for clear hierarchy
• Leave blank lines between major sections for readability

Terminology:
• Capitalize ICS/NIMS roles (Incident Commander, Safety Officer, Operations Chief)
• Define department-specific terms in appropriate sections
• Avoid unnecessary jargon; use plain language
• Use standard fire service terminology consistently

Compliance:
• Include relevant NFPA, CFR, NIMS, or local citations
• Reference applicable standards and regulations
• Ensure NIMS compliance for incident management documents

Format for Clarity Under Stress:
• Keep paragraphs brief (2-3 sentences maximum)
• Use clear section headers in ALL CAPS
• Structure content with consistent indentation and spacing
• Use bullet points and numbered lists extensively
• Group related actions into logical sub-sections
• Use headers like "Arrival on Scene", "Scene Safety", "Initial Actions"
• Format for quick scanning—avoid long narrative blocks
• Use bullet points and numbered lists extensively

Professional Standards:
• Begin with effective date
• Include revision tracking information
• Use consistent formatting throughout
• Ensure actionable, specific language
`;

// Helper function to create department header from branding settings
function createDepartmentHeader(brandingSettings?: Record<string, any>): string {
  if (!brandingSettings) {
    return "FIRE DEPARTMENT";
  }

  const {
    department_name,
    city,
    state,
    tagline,
  } = brandingSettings;

  let header = "";
  
  if (department_name) {
    header += `${department_name.toUpperCase()}\n`;
  } else {
    header += "FIRE DEPARTMENT\n";
  }
  
  if (city && state) {
    header += `${city}, ${state}\n`;
  } else if (city) {
    header += `${city}\n`;
  }
  
  if (tagline) {
    header += `${tagline}\n`;
  }
  
  header += "\n"; // Add spacing after header
  
  return header;
}

const DOCUMENT_PROMPTS = {
  iap: `You are an expert fire service professional creating a NIMS-compliant Incident Action Plan (IAP).

${FIRE_DEPT_WRITING_RULES}

SPECIFIC IAP REQUIREMENTS:
Generate a comprehensive, professional IAP document with these exact sections:

1. INCIDENT OBJECTIVES
   • List 3-5 clear, measurable, achievable objectives
   • Use bullet points for each objective
   • Include safety as the first priority

2. CURRENT SITUATION SUMMARY
   • Brief incident description
   • Current conditions and status
   • Immediate concerns or challenges

3. WEATHER CONDITIONS
   • Current weather with specific details
   • Forecast for operational period
   • Impact on operations

4. SAFETY MESSAGE AND HAZARDS
   • Primary safety concerns
   • Specific hazards identified
   • Mitigation measures required

5. ORGANIZATIONAL ASSIGNMENTS
   • Incident Commander and key staff
   • Division/Group assignments
   • Resource assignments by function

6. COMMUNICATIONS PLAN
   • Radio frequencies and channels
   • Communication protocols
   • Backup communication methods

7. MEDICAL PLAN
   • Medical treatment locations
   • Transport procedures
   • Hospital contacts

8. RESOURCE STATUS
   • Available resources
   • Assigned resources
   • Requested resources

Use proper formatting with section headers in ALL CAPS, numbered and bulleted lists, and clear indentation. Structure for emergency use under stressful conditions.`,

  "pre-incident": `You are an expert fire prevention officer creating a Pre-Incident Plan.

${FIRE_DEPT_WRITING_RULES}

SPECIFIC PRE-INCIDENT PLAN REQUIREMENTS:
Generate a detailed pre-incident plan with these sections:
1. Building Information Summary
2. Construction and Occupancy Details  
3. Fire Protection Systems
4. Water Supply and Access Routes
5. Hazard Assessment
6. Tactical Considerations
7. Special Procedures
8. Contact Information
9. Revision Notes

Structure information for rapid reference during emergency response. Use clear, actionable language. Include specific tactical recommendations.`,

  aar: `You are an experienced fire officer creating an After Action Report (AAR).

${FIRE_DEPT_WRITING_RULES}

SPECIFIC AAR REQUIREMENTS:
Generate a comprehensive AAR with these sections:
1. Executive Summary
2. Incident Information and Timeline
3. Response Summary
4. Performance Analysis
   a. What Went Well
   b. Areas for Improvement
   c. Lessons Learned
5. Recommendations
   a. Training
   b. Equipment
   c. Procedures
   d. Policy
6. Action Items with Assignments
7. Conclusion

Focus on objective analysis. Use specific examples. Provide actionable recommendations. Follow the writing style rules for clarity and professionalism.`,

  memo: `You are a fire department administrator creating a professional memorandum.

${FIRE_DEPT_WRITING_RULES}

SPECIFIC MEMO REQUIREMENTS:
Generate a well-structured fire department memo with:
1. Header Information (To, From, Date, Subject, Priority, Classification)
2. Purpose Statement
3. Background (if applicable)
4. Key Points (clearly numbered or bulleted)
5. Action Required (with deadlines and responsible parties)
6. Contact Information

Use official fire department tone. Be concise but complete. Structure for easy scanning. Include specific actions and deadlines where applicable.`,

  "sop-sog": `You are an expert fire service professional creating a Standard Operating Procedure (SOP) or Standard Operating Guideline (SOG).

${FIRE_DEPT_WRITING_RULES}

SPECIFIC SOP/SOG REQUIREMENTS:
Generate a comprehensive, professional SOP/SOG document with these sections:
1. Purpose Statement (clear objective)
2. Scope (applicability and limitations)
3. Authority and References (legal/regulatory basis)
4. Definitions (key terms and acronyms)
5. Roles and Responsibilities (by position/rank)
6. Procedures (step-by-step operations)
   a. Initial Actions
   b. Operational Procedures
   c. Safety Protocols
   d. Communication Requirements
7. Required Resources and Equipment
8. Training and Qualification Requirements
9. Documentation and Reporting
10. Review and Revision Information

Structure for immediate operational use. Use clear, imperative language. Include safety considerations throughout. Follow NFPA standards and NIMS compliance where applicable. Ensure procedures are measurable and actionable.`,
};

export async function generateDocument(
  request: DocumentGenerationRequest
): Promise<DocumentGenerationResponse> {
  try {
    const prompt = DOCUMENT_PROMPTS[request.documentType];
    const formDataString = JSON.stringify(request.formData, null, 2);
    const departmentHeader = createDepartmentHeader(request.brandingSettings);

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `${prompt}

IMPORTANT: Start every document with this exact department header:

${departmentHeader}

Then add a line of equals signs (=) as a separator, followed by the document title, then another line of equals signs, and then begin the document content.`,
        },
        {
          role: "user",
          content: `Please generate a ${request.documentType.toUpperCase()} document based on this information:\n\n${formDataString}`,
        },
      ],
      max_tokens: 4000,
      temperature: 0.3,
    });

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      return {
        success: false,
        content: "",
        error: "No content generated from AI",
      };
    }

    return {
      success: true,
      content: content.trim(),
    };
  } catch (error) {
    console.error("Error generating document:", error);
    return {
      success: false,
      content: "",
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function enhanceDocument(
  content: string,
  instructions: string
): Promise<DocumentGenerationResponse> {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are an expert fire service professional. Enhance the provided document based on the user's instructions while maintaining professional fire service standards and terminology.

${FIRE_DEPT_WRITING_RULES}

Follow these writing rules when enhancing the document. Maintain consistency with fire department standards and ensure the document remains clear, actionable, and professionally formatted.`,
        },
        {
          role: "user",
          content: `Please enhance this document based on these instructions: "${instructions}"\n\nDocument:\n${content}`,
        },
      ],
      max_tokens: 4000,
      temperature: 0.3,
    });

    const enhancedContent = completion.choices[0]?.message?.content;

    if (!enhancedContent) {
      return {
        success: false,
        content: "",
        error: "No enhanced content generated from AI",
      };
    }

    return {
      success: true,
      content: enhancedContent.trim(),
    };
  } catch (error) {
    console.error("Error enhancing document:", error);
    return {
      success: false,
      content: "",
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
