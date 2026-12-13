"use client";

import { ReactNode } from "react";
import { isViewMode, getCurrentRole } from "@/lib/utils";

interface ViewModeWrapperProps {
  children: ReactNode;
  className?: string;
  showViewModeIndicator?: boolean;
}

export default function ViewModeWrapper({ 
  children, 
  className = "",
  showViewModeIndicator = true 
}: ViewModeWrapperProps) {
  const viewMode = isViewMode();
  const currentRole = getCurrentRole();

  return (
    <div className={`relative ${className}`}>
      {viewMode && showViewModeIndicator && currentRole === "super_admin" && (
        <div className="absolute top-0 right-0 z-10">
          <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-bl-lg border-l border-b border-blue-200">
            View Only
          </div>
        </div>
      )}
      <div className={viewMode && currentRole === "super_admin" ? "pointer-events-none opacity-90" : ""}>
        {children}
      </div>
    </div>
  );
}

// Higher-order component for forms
export function withViewMode<T extends object>(
  Component: React.ComponentType<T>
) {
  return function ViewModeComponent(props: T) {
    const viewMode = isViewMode();
    
    if (viewMode) {
      // Disable form interactions in view mode
      const viewModeProps = {
        ...props,
        disabled: true,
        readOnly: true,
      };
      
      return (
        <ViewModeWrapper>
          <Component {...viewModeProps} />
        </ViewModeWrapper>
      );
    }
    
    return <Component {...props} />;
  };
} 