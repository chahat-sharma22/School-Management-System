"use client";

import React, { useEffect, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import CommonTable from "@/components/ui/CommonTable";
import { FaCalendarAlt } from "react-icons/fa";
import {
  fetchExamScheduleforStudents,
  fetchExamScheduleforStudentsCount,
} from "@/lib/api/examination/exam-results";
import { useTranslation } from "react-i18next";

type TableRow = Record<string, any>;

export default function ExamSchedulePage(): React.JSX.Element {
  const { t } = useTranslation();
  const [data, setData] = useState<TableRow[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const pageSize = 10;

  const loadData = async () => {
    try {
      setLoading(true);
      const offset = (currentPage - 1) * pageSize;
      const studentId = localStorage.getItem("student");
      const result = await fetchExamScheduleforStudents({
        student: Number(studentId),
        offset,
        limit: pageSize,
        searchTerm: search,
      });
      const rows = result.map((item: any) => ({
        id: item.id,
        examName: item["exam."]?.name ?? "-",
        examDescription: item["exam."]?.description ?? "-",
      }));

      setData(rows);
      const count = await fetchExamScheduleforStudentsCount({
        student: Number(studentId),
        searchTerm: search,
      });
      setTotalItems(Number(count));
    } catch (err) {
      console.error("Error loading exam schedule:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      loadData();
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [search, currentPage]);

  return (
    <>
      <CommonTable
        columns={[
          { header: t("examination.examSchedules.table.examName"), accessor: "examName" },
          { header: t("examination.examSchedules.table.description"), accessor: "examDescription" },
        ]}
        data={data}
        title={t("examination.examSchedules.title")}
        subTitle={t("examination.examSchedules.subtitle")}
        icon={<FaCalendarAlt size={28} />}
        titleRight={
          <FormField className="w-64">
            <Input
              placeholder={t("examination.examSchedules.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10   placeholder:text-gray-400/60"
            />
          </FormField>
        }
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={(page) => setCurrentPage(page)}
        loading={loading}
      />
    </>
  );
}
