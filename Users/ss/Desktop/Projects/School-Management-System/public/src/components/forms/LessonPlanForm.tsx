import * as React from "react";
import { cn } from "@/lib/utils";

export interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ className, children, label, error, required, ...props }, ref) => {
    return (
      <div ref={ref} className={cn("space-y-2 mb-2", className)} {...props}>
        {label && (
          <label className="text-sm  font-heading text-gray-400 font-normal leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        {children}
        <p className="text-sm font-medium text-red-500 mt-1 min-h-[1rem]">
          {error || " "}
        </p>      
        </div>
    );
  }
);

FormField.displayName = "FormField";

export { FormField };
