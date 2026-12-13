"use client";
import React from "react";
import { Fragment, type ReactNode } from "react";

import { PiWarningDuotone } from "react-icons/pi";

import { Button, CircularProgress } from "@mui/material";

export default function PopConfirm({
  isOpen,
  onClose,
  onConfirm,
  loading,
  title = "Are you sure?",
  message = "This action will delete all your information. You won’t be able to revert this!",
  confirmLabel = "Yes, delete it",
  cancelLabel = "Cancel",
  type = "delete" // 'delete' (default) or 'save'
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  type?: "delete" | "save";
}): ReactNode {
  const [internalLoading, setInternalLoading] = React.useState(false);

  if (!isOpen) return null;
  // Color scheme based on type
  // const color = type === "save" ? "blue" : "red";
  const iconClass = type === "save" ? "text-blue-500" : "text-red-500";
  const confirmBtnClass =
    type === "save" ? "bg-blue  hover:bg-blue-800 text-white" : "bg-red-600 hover:bg-red-700 text-white";

  return (
    <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-sm p-6 text-center">
        <div className="flex flex-col items-center">
          <PiWarningDuotone className={`${iconClass} mb-4`} size={48} />
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <p className="text-gray-600 mt-2 text-sm whitespace-pre-line">{message}</p>
          <div className="mt-6 flex justify-center gap-4">
            <Button
              onClick={async () => {
                setInternalLoading(true);
                await onConfirm();
                setInternalLoading(false);
              }}
              variant="contained"
              color="error"
              disabled={loading || internalLoading}
              className={`${confirmBtnClass} px-4 py-2 cursor-pointer rounded-md font-medium`}
            >
              {loading || internalLoading ? (
                <CircularProgress size={18} color="inherit" className="mr-2" />
              ) : (
                <Fragment />
              )}
              {confirmLabel}
            </Button>
            <Button
              onClick={onClose}
              variant="outlined"
              disabled={loading || internalLoading}
              color="inherit"
              // eslint-disable-next-line max-len
              className="border border-gray-300 text-gray-700 cursor-pointer px-4 py-2 rounded-md hover:bg-gray-100 font-medium"
            >
              {cancelLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
