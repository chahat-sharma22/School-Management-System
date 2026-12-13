"use client";

import React, { useState, useEffect } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { getReportData } from "@/shared/services/multi-branch/reports";
import { ReportType } from "./index";
import ReportTable from "./ReportTable";
import { useTranslation } from "react-i18next";

interface ReportFormProps {
  selectedReport: ReportType;
  method: string;
}

const ReportForm: React.FC<ReportFormProps> = ({ selectedReport, method }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any[]>([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => setIsClient(true), []);

  useEffect(() => {
    setDateFrom("");
    setDateTo("");
    setSelectedOption("");
    setReportData([]);
  }, [selectedReport]);

  useEffect(() => {
    if (selectedOption !== "option11") {
      setDateFrom("");
      setDateTo("");
    }
  }, [selectedOption]);

  // Validate date inputs
  const validateDates = (): boolean => {
    if (selectedReport === "dailyCollection" || selectedOption === "option11") {
      if (!dateFrom || !dateTo) {
        toast.custom((tItem) => (
          <Toast type="error" message={t("reports.criteria.errorSelectDate")} onClose={() => toast.dismiss(tItem.id)} />
        ));
        return false;
      }
      if (dateFrom > dateTo) {
        toast.custom((tItem) => (
          <Toast type="error" message={t("reports.criteria.errorInvalidDate")} onClose={() => toast.dismiss(tItem.id)} />
        ));
        return false;
      }
    }
    return true;
  };

  const handleSearch = async () => {
    if (typeof window === "undefined") return;

    if (selectedReport !== "dailyCollection" && !selectedOption) {
      toast.error(t("reports.criteria.errorSelectOption"));
      return;
    }

    if (!validateDates()) return;

    try {
      setLoading(true);
      const params =
        selectedReport === "dailyCollection" || selectedOption === "option11"
          ? { from: dateFrom, to: dateTo }
          : { option: selectedOption };

      const result = await getReportData(method, selectedReport, params);
      const data: any[] = Array.isArray(result) ? result : result?.data || [];
      setReportData(data);

      toast.dismiss();

      if (data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.criteria.noData")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      } else {
        toast.custom((tItem) => (
          <Toast type="success" message={t("reports.criteria.fetchSuccess")} onClose={() => toast.dismiss(tItem.id)} />
        ));
      }
    } catch (error) {
      console.error(error);
      toast.dismiss();
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.criteria.fetchError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-md p-5 shadow-sm">
        <h3 className="text-2xl font-semibold mb-4 border-b border-gray-100 pb-2">{t("reports.criteria.selectCriteria")}</h3>

        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          {selectedReport !== "dailyCollection" && (
            <div className="md:w-1/2">
              <FormInput
                label={t("reports.criteria.selectOption")}
                type="select"
                value={selectedOption}
                placeholder={t("reports.criteria.selectOptionPlaceholder")}
                onChange={(value) => setSelectedOption(value as string)}
                required
                options={[
                  { label: t("reports.criteria.options.option1"), value: "option1" },
                  { label: t("reports.criteria.options.option2"), value: "option2" },
                  { label: t("reports.criteria.options.option3"), value: "option3" },
                  { label: t("reports.criteria.options.option4"), value: "option4" },
                  { label: t("reports.criteria.options.option5"), value: "option5" },
                  { label: t("reports.criteria.options.option6"), value: "option6" },
                  { label: t("reports.criteria.options.option7"), value: "option7" },
                  { label: t("reports.criteria.options.option8"), value: "option8" },
                  { label: t("reports.criteria.options.option9"), value: "option9" },
                  { label: t("reports.criteria.options.option10"), value: "option10" },
                  { label: t("reports.criteria.options.option11"), value: "option11" }
                ]}
              />
            </div>
          )}

          {(selectedReport === "dailyCollection" || selectedOption === "option11") && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label={t("reports.criteria.dateFrom")}
                type="date"
                required
                value={dateFrom}
                onChange={(value) => setDateFrom(value as string)}
              />
              <FormInput
                label={t("reports.criteria.dateTo")}
                type="date"
                required
                value={dateTo}
                onChange={(value) => setDateTo(value as string)}
              />
            </div>
          )}

          <div className="w-full flex justify-end pt-3">
            <Button
              type="button"
              text={loading ? t("reports.criteria.fetching") : t("reports.criteria.search")}
              onClick={handleSearch}
              className="bg-[#4E99AD]"
              disabled={
                loading ||
                (selectedReport !== "dailyCollection" && !selectedOption) ||
                ((selectedReport === "dailyCollection" || selectedOption === "option11") && (!dateFrom || !dateTo))
              }
            />
          </div>
        </form>
      </div>

      {isClient && reportData.length > 0 && <ReportTable data={reportData} selectedReport={selectedReport} />}
    </>
  );
};

export default ReportForm;
