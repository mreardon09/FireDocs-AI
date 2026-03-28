import {
  AlertTriangle,
  Building2,
  ClipboardList,
  Mail,
  FileText,
  List,
} from "lucide-react";

// Map of icon names to Lucide components
export const iconMap = {
  AlertTriangle,
  Building2,
  ClipboardList,
  Mail,
  FileText,
  List,
} as const;

// Type for valid icon names
export type IconName = keyof typeof iconMap;

// Utility function to get icon component by name
export function getIcon(iconName: string) {
  return iconMap[iconName as IconName] || FileText;
}
