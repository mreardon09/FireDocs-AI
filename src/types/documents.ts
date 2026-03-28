export type DocumentType = "iap" | "pre-incident" | "aar" | "memo";

export interface BaseDocument {
  id: string;
  user_id: string;
  document_type: DocumentType;
  title: string;
  content: Record<string, unknown>;
  generated_content?: string;
  pdf_url?: string;
  docx_url?: string;
  status: "draft" | "generated" | "completed";
  created_at: string;
  updated_at: string;
}

export interface IAPDocument extends BaseDocument {
  document_type: "iap";
  content: {
    header: {
      incidentName: string;
      incidentNumber: string;
      dateTime: string;
      operationalPeriod: string;
      incidentCommander: string;
      safetyOfficer: string;
    };
    situation: {
      incidentType: string;
      location: string;
      size: string;
      weather: {
        temperature: number;
        windSpeed: number;
        windDirection: string;
        humidity: number;
        visibility: string;
      };
      hazards: string[];
      constraints: string[];
    };
    mission: {
      primaryObjective: string;
      secondaryObjectives: string[];
      priorities: string[];
    };
    execution: {
      strategy: "Offensive" | "Defensive" | "Transitional";
      tactics: string[];
      assignments: Array<{
        division: string;
        assignment: string;
        resources: string[];
        reportTo: string;
      }>;
    };
    logistics: {
      communications: {
        commandFreq: string;
        tacticalFreqs: string[];
        emergencyFreq: string;
      };
      medical: {
        treatmentLocation: string;
        transportationUnit: string;
        hospital: string;
      };
      rehabilitation: {
        location: string;
        resources: string[];
      };
    };
    command: {
      commandPost: string;
      stagingArea: string;
      incidentCommander: string;
      safetyOfficer: string;
      publicInfoOfficer?: string;
    };
  };
}

export interface PreIncidentDocument extends BaseDocument {
  document_type: "pre-incident";
  content: {
    buildingInfo: {
      name: string;
      address: string;
      gpsCoordinates: string;
      buildingType:
        | "Commercial"
        | "Residential"
        | "Industrial"
        | "Educational"
        | "Healthcare"
        | "Assembly";
      constructionType:
        | "Type I"
        | "Type II"
        | "Type III"
        | "Type IV"
        | "Type V";
      yearBuilt: number;
      squareFootage: number;
      stories: number;
      basement: boolean;
    };
    occupancy: {
      occupancyType: string;
      maxOccupancy: number;
      operatingHours: string;
      specialPopulations: string[];
    };
    hazards: {
      fireHazards: string[];
      chemicalHazards: string[];
      structuralHazards: string[];
      environmentalHazards: string[];
    };
    fireProtection: {
      sprinklerSystem: boolean;
      sprinklerType?: string;
      fireAlarmSystem: boolean;
      smokeDetection: boolean;
      fireExtinguishers: string[];
      standpipeSystem: boolean;
      emergencyLighting: boolean;
    };
    waterSupply: {
      hydrants: Array<{
        location: string;
        flowRate: number;
        condition: "Good" | "Fair" | "Poor";
      }>;
      staticWaterSources: string[];
      waterSupplyIssues: string[];
    };
    access: {
      primaryAccess: string;
      secondaryAccess: string[];
      keyBox: boolean;
      keyBoxLocation?: string;
      accessRestrictions: string[];
    };
    specialConsiderations: {
      utilities: {
        electricalShutoff: string;
        gasShutoff: string;
        waterShutoff: string;
      };
      elevators: number;
      roofAccess: string[];
      ventilation: string[];
    };
    contacts: {
      buildingManager: {
        name: string;
        phone: string;
        afterHours: string;
      };
      keyHolders: Array<{
        name: string;
        phone: string;
      }>;
    };
  };
}

export interface AARDocument extends BaseDocument {
  document_type: "aar";
  content: {
    incidentInfo: {
      incidentNumber: string;
      incidentType: string;
      dateTime: string;
      location: string;
      alarmTime: string;
      dispatchTime: string;
      enrouteTime: string;
      arrivalTime: string;
      controlledTime?: string;
      clearTime: string;
    };
    response: {
      unitsDispatched: string[];
      personnelCount: number;
      incidentCommander: string;
      mutualAid: string[];
    };
    narrative: {
      incidentSummary: string;
      actionsPerformed: string[];
      challengesFaced: string[];
    };
    performance: {
      whatWentWell: string[];
      areasForImprovement: string[];
      lessonsLearned: string[];
    };
    recommendations: {
      training: string[];
      equipment: string[];
      procedures: string[];
      policy: string[];
    };
    followUp: {
      actionItems: Array<{
        item: string;
        assignedTo: string;
        dueDate: string;
        status: "Pending" | "In Progress" | "Complete";
      }>;
    };
  };
}

export interface MemoDocument extends BaseDocument {
  document_type: "memo";
  content: {
    header: {
      to: string;
      from: string;
      date: string;
      subject: string;
      priority: "Routine" | "Important" | "Urgent";
      classification: "Internal" | "External" | "Public";
    };
    purpose: string;
    background?: string;
    keyPoints: string[];
    actionRequired?: {
      action: string;
      deadline?: string;
      responsibleParty?: string;
    };
    attachments?: string[];
    contactInfo: {
      name: string;
      title: string;
      phone: string;
      email: string;
    };
  };
}

export type Document =
  | IAPDocument
  | PreIncidentDocument
  | AARDocument
  | MemoDocument;
