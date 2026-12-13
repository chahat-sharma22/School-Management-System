"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface ModalProps {
  isOpen: boolean;
  modalClasses?: {
    container?: string;
    header?: string;
    content?: string
  };
  onClose: () => void;
  children: React.ReactNode;
  title?: string | React.ReactNode;
  subTitle?: string | React.ReactNode;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  showClose?: boolean;
  minHeight?: string;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-4xl",
  full: "max-w-[95vw]",
  fit: "w-fit max-w-[95vw]",
};

export function Modal({
  isOpen,
  onClose,
  children,
  title,
  subTitle,
  icon,
  size = "md",
  showClose = true,
  minHeight,
  modalClasses = {
    container: "",
    header: "",
    content: ""
  }
}: ModalProps) {
  // ✅ Always run hooks before conditional returns
  React.useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-[1000] flex items-center justify-center ${modalClasses.container}`} >
      {/* Overlay */}

      <div
        className={`fixed inset-0 bg-black/60  transition-opacity duration-200 z-[1000]`}
        onClick={onClose}
        aria-hidden="true"
        style={{ pointerEvents: "auto" }}
      />
      {/* Modal Box */}
      <div
        className={cn(
          "relative z-[1010] w-full bg-white border border-gray-200 rounded-2xl shadow-2xl animate-modal-in px-4 pb-4",
          sizeClasses[size],
          modalClasses.content
        )}
        style={{
          maxHeight: "95vh",
          minHeight: minHeight || "auto",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex items-start justify-between px-2 pt-6 pb-2 mb-2 ${modalClasses.header}`}>
          {(icon || title || subTitle) && (
            <div className="flex items-center gap-3">
              {icon && (
                <span className="rounded-full bg-[#4E99AD]/10 w-14 h-14 flex items-center justify-center">
                  {React.cloneElement(icon as React.ReactElement, {
                    size: 30,
                    className: "text-[#4E99AD]",
                  })}
                </span>
              )}
              {title && (
                <div>
                  <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                    {title}
                  </h2>
                  {subTitle && (
                    <div className="text-[13.5px] font-heading font-normal tracking-wide text-gray-400 mt-1.5">
                      {subTitle}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {showClose && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="ml-4 p-2 rounded-full hover:bg-gray-100 transition-colors absolute right-2 top-4 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="flex flex-col overflow-y-auto max-h-[calc(95vh-5rem)]">
          {children}
        </div>
      </div>
      <style jsx global>{`
        @keyframes modal-in {
          0% {
            opacity: 0;
            transform: scale(0.96) translateY(20px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .animate-modal-in {
          animation: modal-in 0.22s cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}</style>
    </div>
  );
}
