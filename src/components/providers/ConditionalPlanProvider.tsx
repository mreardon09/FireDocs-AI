"use client";

import { usePathname } from "next/navigation";
import { PlanProvider } from "@/contexts/PlanContext";

interface ConditionalPlanProviderProps {
  children: React.ReactNode;
}

// Pages that need the PlanProvider (authenticated dashboard pages)
const AUTHENTICATED_ROUTES = [
  '/dashboard',
  '/documents',
  '/billing',
  '/settings', 
  '/customize'
];

export function ConditionalPlanProvider({ children }: ConditionalPlanProviderProps) {
  const pathname = usePathname();
  
  // Check if current route needs plan context
  const needsPlanContext = AUTHENTICATED_ROUTES.some(route => 
    pathname.startsWith(route)
  );

  if (needsPlanContext) {
    return <PlanProvider>{children}</PlanProvider>;
  }

  // For public routes (login, register, home), don't provide plan context
  return <>{children}</>;
}