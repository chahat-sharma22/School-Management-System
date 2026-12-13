"use client";

import React from "react";
import { RiDownloadLine } from "react-icons/ri";
import { calculateDays, formatDateToDDMMYYYY } from "../utils";
import { useTranslation } from "react-i18next";

type Props = {
  selectedLeaveDetails: any;
  isParentOrStudent: boolean;
  staffList: Array<{ id: number; first_name: string; last_name: string }>;
  leaveTypes: Array<{ id: number; name: string }>;
  handleDownloadFile: (documentData: any, filename: string) => void;
};

export default function StudentDetailsModalContent({
  selectedLeaveDetails,
  isParentOrStudent,
  staffList,
  leaveTypes,
  handleDownloadFile,
}: Props) {
  const { t } = useTranslation();
  if (!selectedLeaveDetails) return null;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          {isParentOrStudent ? (
            <>
              <div className="border-b border-gray-200 pb-2">
                <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.student')}</div>
                <div className="text-gray-600 text-sm">
                  {selectedLeaveDetails._raw?.["student."]?.first_name}{" "}
                  {selectedLeaveDetails._raw?.["student."]?.last_name}
                </div>
              </div>
              <div className="border-b border-gray-200 pb-2">
                <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.class')}</div>
                <div className="text-gray-600 text-sm">{selectedLeaveDetails.class_name}</div>
              </div>
              <div className="border-b border-gray-200 pb-2">
                <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.section')}</div>
                <div className="text-gray-600 text-sm">{selectedLeaveDetails.section_name}</div>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-gray-200 pb-2">
                <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.name')}</div>
                <div className="text-gray-600 text-sm">
                  {(() => {
                    const staffId = selectedLeaveDetails.staff_name;
                    const staff = staffList.find((s) => s.id === staffId);
                    return staff ? `${staff.first_name} ${staff.last_name}`.trim() : "N/A";
                  })()}
                </div>
              </div>
              <div className="border-b border-gray-200 pb-2">
                <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.leaveType')}</div>
                <div className="text-gray-600 text-sm">
                  {(() => {
                    const leaveTypeId = selectedLeaveDetails.leave_type;
                    const leaveType = leaveTypes.find((lt) => lt.id === leaveTypeId);
                    return leaveType?.name || "N/A";
                  })()}
                </div>
              </div>
            </>
          )}

          <div className="border-b border-gray-200 pb-2">
            <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.status')}</div>
            <div className="text-gray-600 text-sm">
              <span
                className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  selectedLeaveDetails.status === "Pending"
                    ? "bg-amber-100 text-amber-600"
                    : selectedLeaveDetails.status === "Approved"
                    ? "bg-lime-100 text-lime-600"
                    : ["Denied", "Rejected", "Disapproved"].includes(selectedLeaveDetails.status)
                    ? "bg-red-100 text-red-600"
                    : "bg-gray-300 text-black"
                }`}
              >
                {selectedLeaveDetails.status}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="border-b border-gray-200 pb-2">
            <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.applyDate')}</div>
            <div className="text-gray-600 text-sm">{formatDateToDDMMYYYY(selectedLeaveDetails.apply_date)}</div>
          </div>

          <div className="border-b border-gray-200 pb-2">
            <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.leave')}</div>
            <div className="text-gray-600 text-sm whitespace-nowrap">
              {(() => {
                const from = isParentOrStudent ? selectedLeaveDetails.from_date : selectedLeaveDetails.leave_from;
                const to = isParentOrStudent ? selectedLeaveDetails.to_date : selectedLeaveDetails.leave_to;
                const days = calculateDays(from, to);
                return `${formatDateToDDMMYYYY(from)} - ${formatDateToDDMMYYYY(to)} (${days} Days)`;
              })()}
            </div>
          </div>

          <div className="border-b border-gray-200 pb-2">
            <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.download')}</div>
            <div className="text-gray-600 text-sm">
              {isParentOrStudent ? (
                selectedLeaveDetails._raw?.attachment_url ? (
                  <button
                    className="flex items-center gap-2 text-[#4E99AD] hover:text-[#4E99AD] text-sm"
                    onClick={() =>
                      handleDownloadFile(
                        selectedLeaveDetails,
                        selectedLeaveDetails._raw?.attachment_filename ?? "file"
                      )
                    }
                  >
                    <RiDownloadLine size={16} />
                    <span className="underline">
                      {selectedLeaveDetails._raw?.attachment_filename ?? t('humanResource.applyLeave.details.downloadCta')}
                    </span>
                  </button>
                ) : (
                  <span className="text-gray-400">{t('humanResource.applyLeave.toast.noFile')}</span>
                )
              ) : selectedLeaveDetails.document_filename ? (
                <button
                  className="flex items-center gap-2 text-[#4E99AD] hover:text-[#4E99AD] text-sm"
                  onClick={() => handleDownloadFile(selectedLeaveDetails, selectedLeaveDetails.document_filename)}
                >
                  <RiDownloadLine size={16} />
                  <span className="underline">{selectedLeaveDetails.document_filename}</span>
                </button>
              ) : (
                <span className="text-gray-400">{t('humanResource.applyLeave.toast.noFile')}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mt-4">
        <div className="border-b border-gray-200 pb-2">
          <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.reason')}</div>
          <div className="text-gray-600 text-sm">{selectedLeaveDetails.reason || "N/A"}</div>
        </div>

        <div className="border-b border-gray-200 pb-2">
          <div className="font-bold text-gray-700 mb-1 text-sm">{t('humanResource.applyLeave.details.note')}</div>
          <div className="text-gray-600 text-sm">{selectedLeaveDetails.note || "N/A"}</div>
        </div>
      </div>
    </div>
  );
}


