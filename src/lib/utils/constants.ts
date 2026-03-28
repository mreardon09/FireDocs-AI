export const SUBSCRIPTION_PLANS = {
  trial: {
    name: "Free Trial",
    price: 0,
    priceId: "trial",
    documentLimit: 3,
    trialDays: 14,
    features: [
      "3 documents total",
      "All 5 document types",
      "PDF downloads only",
      "14-day trial period",
      "Email support",
    ],
    limitations: [
      "Limited to 3 documents",
      "No DOCX downloads",
      "No custom branding",
      "Basic features only",
    ],
  },
  expired: {
    name: "Trial Expired",
    price: 0,
    priceId: "expired",
    documentLimit: 0,
    trialDays: 0,
    features: [
      "Trial period ended",
      "Subscribe to continue",
    ],
    limitations: [
      "Cannot create documents",
      "Must upgrade to continue",
    ],
  },
  basic: {
    name: "Company Officer",
    price: 50,
    priceId: "price_basic", // Will be replaced with actual Stripe price IDs
    documentLimit: 25,
    features: [
      "25 documents per month",
      "All 5 document types",
      "PDF downloads only",
      "Basic document history (6 months)",
      "Email support (48-hour response)",
      "Single user account",
    ],
    limitations: [
      "No DOCX downloads",
      "No custom branding",
      "Basic reporting only",
    ],
  },
  professional: {
    name: "Battalion Chief",
    price: 100,
    priceId: "price_professional",
    documentLimit: 50,
    features: [
      "50 documents per month",
      "All features from Company Officer",
      "DOCX downloads included",
      "Custom department branding/logos",
      "Extended document history (2 years)",
      "Up to 5 user accounts per department",
      "Document collaboration features",
    ],
  },
  enterprise: {
    name: "Command Staff",
    price: 200,
    priceId: "price_enterprise",
    documentLimit: 100,
    features: [
      "100 documents per month",
      "All features from Battalion Chief",
      "Custom template builder",
      "Advanced AI with department-specific learning",
      "Unlimited document history",
      "Up to 10 user accounts per department",
    ],
  },
} as const;

export const DOCUMENT_TYPES = {
  iap: {
    name: "Incident Action Plan",
    description: "Generate comprehensive IAPs following NIMS standards",
    icon: "AlertTriangle",
  },
  "pre-incident": {
    name: "Pre-Incident Plan",
    description: "Create detailed pre-incident plans for target hazards",
    icon: "Building2",
  },
  aar: {
    name: "After Action Report",
    description: "Document lessons learned and improvements",
    icon: "ClipboardList",
  },
  memo: {
    name: "Communication Memo",
    description: "Professional memos and communications",
    icon: "Mail",
  },
  "sop-sog": {
    name: "SOP/SOG",
    description: "Standard Operating Procedures and Guidelines",
    icon: "List",
  },
} as const;

export const INCIDENT_TYPES = [
  "Structure Fire",
  "Wildfire",
  "Hazmat",
  "Medical Emergency",
  "Technical Rescue",
  "Motor Vehicle Accident",
  "Other",
] as const;

export const BUILDING_TYPES = [
  "Commercial",
  "Residential",
  "Industrial",
  "Educational",
  "Healthcare",
  "Assembly",
] as const;

export const CONSTRUCTION_TYPES = [
  "Type I",
  "Type II",
  "Type III",
  "Type IV",
  "Type V",
] as const;

export const DEPARTMENT_SIZES = [
  "1-25 personnel",
  "26-50 personnel",
  "51-100 personnel",
  "101-250 personnel",
  "250+ personnel",
] as const;
