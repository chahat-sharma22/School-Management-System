"use client";

import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import ReportTable from "./ReportTable";
import { fetchOverview } from "@/shared/services/multi-branch/overview";
import { IoPrintSharp } from "react-icons/io5";
import { CircularProgress } from "@mui/material";

interface OverviewData {
  fees_details?: Record<string, any>[];
  transport_fees_details?: Record<string, any>[];
  student_admission?: Record<string, any>[];
  library_details?: Record<string, any>[];
  alumni_students?: Record<string, any>[];
  staff_payroll?: Record<string, any>[];
  staff_attendance?: Record<string, any>[];
  user_log_details?: Record<string, any>[];
}

// Helper function to format today's date
const formatTodayDate = (): string => {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const OverviewPage: React.FC = () => {
  const { t } = useTranslation();
  const [overview, setOverview] = useState<OverviewData>({});
  const [loading, setLoading] = useState(true);
  const printRef = useRef<HTMLDivElement>(null);

  const loadOverview = async () => {
    try {
      setLoading(true);
      const result = await fetchOverview();
      setOverview(result);
    } catch (error) {
      console.error("Error fetching overview:", error);
      toast.error(t("multiBranchOverview.toast.loadFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handlePrint = () => {
    if (!printRef.current) return;

    const originalContent = document.body.innerHTML;
    const printContent = printRef.current.innerHTML;

    const printStyles = `
      <style>
        body { font-family: Arial, sans-serif; padding: 10px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; font-size: 12px; }
        th { background-color: #f4f4f4; text-transform: capitalize; }
        td { white-space: normal; word-break: break-word; }
        table { overflow: visible !important; display: table !important; }
        div { overflow: visible !important; }

        @media print {
          body { -webkit-print-color-adjust: exact; }
          * { overflow: visible !important; }
        }
      </style>
    `;

    document.body.innerHTML = printStyles + printContent;
    window.print();
    document.body.innerHTML = originalContent;
    window.location.reload();
  };

  const today = formatTodayDate();


  return (
    loading ? (
      <div className="flex justify-center items-center min-h-[400px]">
      <CircularProgress size={32} />
    </div>
    ) : (
      <div className="p-3 space-y-6">
      {/* Header with Print Button */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold">{t("multiBranchOverview.header.title")}</h2>
        <button
          onClick={handlePrint}
          className="px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-[#4E99AD] hover:opacity-90 transition-colors text-sm"
        >
          <IoPrintSharp />
        </button>
      </div>

      {/* Content to print */}
      <div ref={printRef} className="space-y-6">
        {overview.fees_details && (
          <ReportTable
            title={t("multiBranchOverview.titles.feesDetails")}
            data={overview.fees_details}
            loading={loading}
          />
        )}

        {overview.transport_fees_details && (
          <ReportTable
            title={t("multiBranchOverview.titles.transportFeesDetails")}
            data={overview.transport_fees_details}
            loading={loading}
          />
        )}

        {overview.student_admission && (
          <ReportTable
            title={t("multiBranchOverview.titles.studentAdmission")}
            data={overview.student_admission}
            loading={loading}
          />
        )}

        {overview.library_details && (
          <ReportTable
            title={t("multiBranchOverview.titles.libraryDetails")}
            data={overview.library_details}
            loading={loading}
          />
        )}

        {overview.alumni_students && (
          <ReportTable
            title={t("multiBranchOverview.titles.alumniStudents")}
            data={overview.alumni_students}
            loading={loading}
          />
        )}

        {overview.staff_payroll && (
          <ReportTable
            title={t("multiBranchOverview.titles.staffPayroll")}
            data={overview.staff_payroll}
            loading={loading}
          />
        )}

        {overview.staff_attendance && (
          <ReportTable
            title={t("multiBranchOverview.titles.staffAttendanceOf", { date: today })}
            data={overview.staff_attendance}
            loading={loading}
          />
        )}

        {overview.user_log_details && (
          <ReportTable
            title={t("multiBranchOverview.titles.userLogDetails")}
            data={overview.user_log_details}
            loading={loading}
          />
        )}
      </div>
    </div>
    )
  )
};

export default OverviewPage;
