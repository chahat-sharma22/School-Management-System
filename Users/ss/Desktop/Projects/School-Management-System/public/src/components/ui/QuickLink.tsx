"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

export interface ModalProps {
  isOpen: boolean;
  sidenav: boolean;
  modalClasses?: {
    container?: string;
    header?: string;
    content?: string;
  };
  onClose: () => void;
  children: React.ReactNode;
  title?: string | React.ReactNode;
  subTitle?: string | React.ReactNode;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "xxl" | "full";
  showClose?: boolean;
  minHeight?: string;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-4xl",
  xxl: "max-w-6xl",
  full: "max-w-[95vw]",
};

export function QuickLink({
  isOpen,
  sidenav,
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
    content: "",
  },
}: ModalProps) {
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"; // disable background scroll
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        `fixed inset-0 z-[1000] flex items-start justify-center ${
          !sidenav ? "pl-17" : "pl-65"
        } pt-16.5 pr-2 overflow-y-auto`, // allow modal scrolling if needed
        modalClasses.container
      )}
    >
      {/* Overlay (background) */}
      <div
        className="fixed inset-0  transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal box */}
      <div
        className={cn(
          "relative z-[1010] w-full bg-white border border-gray-200 rounded-2xl shadow-2xl animate-modal-in p-2.5 overflow-y-auto",
          sizeClasses[size],
          modalClasses.content
        )}
        style={{
          maxHeight: "95vh", // modal never exceeds viewport
          minHeight: minHeight || "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (optional) */}
        {(title || showClose) && (
          <div
            className={cn(
              "flex justify-between items-center border-b border-gray-200 pb-2 mb-3",
              modalClasses.header
            )}
          >
            <div className="flex items-center gap-2">
              {icon && <span>{icon}</span>}
              {title && (
                <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
              )}
            </div>
            {showClose && (
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-800 transition"
              >
                <X size={20} />
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex flex-col">{children}</div>
      </div>

      {/* Animation */}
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
