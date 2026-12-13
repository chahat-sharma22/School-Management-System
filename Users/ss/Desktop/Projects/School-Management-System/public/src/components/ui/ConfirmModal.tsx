"use client";
// import { XCircle } from "lucide-react";
import { PiWarningDuotone } from "react-icons/pi";
export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action will delete all your information. You won’t be able to revert this!",
  confirmLabel = "Yes, delete it",
  cancelLabel = "Cancel",
  type = "delete" // 'delete' (default) or 'save'
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: "delete" | "save";
}) {
  if (!isOpen) return null;

  // Color scheme based on type
  const color = type === "save" ? "#4E99AD" : "red";
  const iconClass = type === "save" ? "text-[#4E99AD]" : "text-red-500";
  const confirmBtnClass =
    type === "save" ? "bg-[#4E99AD]  hover:bg-[#4E99AD]/80 text-white" : "bg-red-600 hover:bg-red-700 text-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-sm p-6 text-center">
        <div className="flex flex-col items-center">
          <PiWarningDuotone className={`${iconClass} mb-4`} size={48} />
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <p className="text-gray-600 mt-2 text-sm whitespace-pre-line">{message}</p>
          <div className="mt-6 flex justify-center gap-4">
            <button
              onClick={onConfirm}
              className={`${confirmBtnClass} px-4 py-2 cursor-pointer rounded-md font-medium`}
            >
              {confirmLabel}
            </button>
            <button
              onClick={onClose}
              className="border border-gray-300 text-gray-700 cursor-pointer px-4 py-2 rounded-md hover:bg-gray-100 font-medium"
            >
              {cancelLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
