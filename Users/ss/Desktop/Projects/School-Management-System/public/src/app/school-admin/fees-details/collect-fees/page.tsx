"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchStudentsForCollectFees } from "@/lib/api/student-info/student-details";
import { useRouter } from "next/navigation";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";
import CommonTable from "@/components/ui/CommonTable";

const CollectFeesPage: React.FC = () => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [criteria, setCriteria] = useState({ class: "", section: "" });
  const [keyword, setKeyword] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [filteredData, setFilteredData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classOptions, setClassOptions] = useState<any[]>([]);
  const [sectionOptions, setSectionOptions] = useState<any[]>([]);
  const [classMap, setClassMap] = useState<Record<number, string>>({});
  const [sectionMap, setSectionMap] = useState<Record<number, string>>({});
  const actions = getModuleActions("Fees Collection", "Collect Fees");
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const classRes = await fetchClasses();
        const classesArr = Array.isArray(classRes) ? classRes : classRes?.result || [];
        setClassOptions(classesArr);
        const cmap: Record<number, string> = {};
        classesArr.forEach((c: any) => (cmap[c.id] = c.name));
        setClassMap(cmap);

        const secRes = await fetchSections();
        let sectionsData: any[] = [];
        if (secRes && typeof secRes === "object" && "sections" in secRes) {
          sectionsData = (secRes as { sections: any[] }).sections || [];
        } else if (secRes && typeof secRes === "object" && "result" in secRes) {
          const result = (secRes as { result: unknown }).result;
          sectionsData = Array.isArray(result) ? result : [];
        } else if (Array.isArray(secRes)) {
          sectionsData = secRes;
        }
        const sortedSections = sectionsData.slice().sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        setSectionOptions(sortedSections);
        const smap: Record<number, string> = {};
        sortedSections.forEach((s: any) => (smap[s.id] = s.name));
        setSectionMap(smap);

        // students
        await fetchStudents();
      } catch (err) {
        // non-fatal, continue
        console.error("Initial load error:", err);
      }
    };

    loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchStudentsForCollectFees([]);
      const students = Array.isArray(result) ? result : result?.result || [];
      setData(students);
      setFilteredData(students);
    } catch (err: any) {
      setError(err?.message || t("feesDetails.collect.fetchFailed") || "Failed to fetch students");
      setData([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCriteriaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCriteria = { ...criteria, [e.target.name]: e.target.value };
    setCriteria(newCriteria);
    applyFilters(newCriteria, keyword);
  };

  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newKeyword = e.target.value;
    setKeyword(newKeyword);
    applyFilters(criteria, newKeyword);
  };

  const applyFilters = (criteriaObj: { class: string; section: string }, kwRaw: string) => {
    let filtered = [...data];

    if (criteriaObj.class) {
      filtered = filtered.filter((row) => row.class_ === Number(criteriaObj.class));
    }
    if (criteriaObj.section) {
      filtered = filtered.filter((row) => row.section === Number(criteriaObj.section));
    }

    const kw = (kwRaw || "").trim().toLowerCase();
    if (kw) {
      filtered = filtered.filter((row) => {
        const first = String(row.first_name || "").toLowerCase();
        const last = String(row.last_name || "").toLowerCase();
        const father = String(row?.["parents."]?.father_name || row.father_name || "").toLowerCase();
        const adm = String(row.admission_no || "").toLowerCase();
        const mobile = String(row.mobile_number || "").toLowerCase();
        return first.includes(kw) || last.includes(kw) || father.includes(kw) || adm.includes(kw) || mobile.includes(kw);
      });
    }

    setFilteredData(filtered);
  };

  const buildExportFilters = (keyword = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (criteria.class) filters.push(["class_", "=", Number(criteria.class)]);
    if (criteria.section) filters.push(["section", "=", Number(criteria.section)]);
    if (keyword) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["first_name", "ilike", `%${keyword}%`],
              ["admission_no", "ilike", `%${keyword}%`],
              ["class_.name", "ilike", `%${keyword}%`],
              ["section.name", "ilike", `%${keyword}%`],
              ["mobile_number", "ilike", `%${keyword}%`],
              ["parents.father_name", "ilike", `%${keyword}%`],
            ]
          ]
        ]
      );
    }

    return filters;
  };

  // safe date formatter (handles {year,month,day} objects)
  const formatDate = (dateObj: any) => {
    if (!dateObj) return "";
    if (typeof dateObj === "string") return dateObj;
    if (typeof dateObj === "object" && "year" in dateObj && "month" in dateObj && "day" in dateObj) {
      try {
        const locale = i18n?.language || (typeof navigator !== "undefined" ? navigator.language : "en-US");
        const date = new Date(Number(dateObj.year), Number(dateObj.month) - 1, Number(dateObj.day));
        return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
      } catch {
        const mm = String(dateObj.month).padStart(2, "0");
        const dd = String(dateObj.day).padStart(2, "0");
        return `${dd}/${mm}/${dateObj.year}`;
      }
    }
    return String(dateObj);
  };

  // Define CommonTable columns (use accessor + cell(value, row))
  const columns = [
    {
      header: t("feesDetails.collect.table.class"),
      accessor: "class_",
      cell: (value: any, row: any) => classMap[value] || value?.name || row?.["class_."]?.name || value || ""
    },
    {
      header: t("feesDetails.collect.table.section"),
      accessor: "section",
      cell: (value: any, row: any) => sectionMap[value] || value?.name || row?.["section"]?.name || value || ""
    },
    {
      header: t("feesDetails.collect.table.admissionNo"),
      accessor: "admission_no",
      cell: (value: any) => value ?? ""
    },
    {
      header: t("feesDetails.collect.table.studentName"),
      accessor: "first_name",
      cell: (_value: any, row: any) => `${row?.first_name ?? ""} ${row?.last_name ?? ""}`.trim()
    },
    {
      header: t("feesDetails.collect.table.fatherName"),
      accessor: "father_name",
      cell: (_value: any, row: any) => (row?.["parents."][0]?.father_name || row?.father_name || "")
    },
    {
      header: t("feesDetails.collect.table.dob"),
      accessor: "date_of_birth",
      cell: (value: any, row: any) => formatDate(value ?? row?.date_of_birth)
    },
    {
      header: t("feesDetails.collect.table.mobile"),
      accessor: "mobile_number",
      cell: (value: any) => value ?? ""
    },
    {
      header: t("feesDetails.collect.table.action"),
      accessor: "action",
      cell: (_value: any, row: any) => (
        <button
          className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white px-3 py-1 rounded text-sm cursor-pointer"
          onClick={() => router.push(`/school-admin/fees-details/collect-fees/${row.id}`)}
        >
          {t("feesDetails.collect.table.collectButton")}
        </button>
      )
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        {/* Header */}
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#2563eb" fillOpacity="0.15" />
                <path d="M12 13.5c2.485 0 4.5-2.015 4.5-4.5S14.485 4.5 12 4.5 7.5 6.515 7.5 9s2.015 4.5 4.5 4.5Zm0 1.5c-2.97 0-9 1.485-9 4.5V21h18v-1.5c0-3.015-6.03-4.5-9-4.5Z" fill="#2563eb" />
                <circle cx="12" cy="12" r="12" fill="#2563eb" fillOpacity="0.15" />
                <path d="M12 13.5c2.485 0 4.5-2.015 4.5-4.5S14.485 4.5 12 4.5 7.5 6.515 7.5 9s2.015 4.5 4.5 4.5Zm0 1.5c-2.97 0-9 1.485-9 4.5V21h18v-1.5c0-3.015-6.03-4.5-9-4.5Z" fill="#2563eb" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("feesDetails.collect.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("feesDetails.collect.subtitle")}
              </div>
            </div>
          </div>
        </Flex>

        {/* Criteria card */}
        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <div className="text-lg font-semibold mb-2">{t("feesDetails.collect.criteria.title")}</div>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("feesDetails.collect.criteria.class")} <span className="text-red-600">*</span>
                  </label>
                  <select
                    name="class"
                    value={criteria.class}
                    onChange={handleCriteriaChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  >
                    <option value="">{t("feesDetails.collect.criteria.select")}</option>
                    {classOptions.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("feesDetails.collect.criteria.section")}</label>
                  <select
                    name="section"
                    value={criteria.section}
                    onChange={handleCriteriaChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                  >
                    <option value="">{t("feesDetails.collect.criteria.select")}</option>
                    {sectionOptions.map((sec) => (
                      <option key={sec.id} value={sec.id}>{sec.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 items-end mt-4">
                <div className="flex items-end gap-3 flex-1 min-w-[300px]">
                  {/* Search input */}
                  <div className="flex-1">
                    <label className="block font-medium mb-1">
                      {t('feesDetails.collect.criteria.keyword')}
                    </label>
                    <input
                      name="keyword"
                      value={keyword}
                      onChange={handleKeywordChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                      placeholder={t('feesDetails.collect.criteria.keywordPlaceholder')}
                    />
                  </div>

                  {/* Export button */}
                  <div className="mb-[2px]">
                    {/* small margin tweak to align with input bottom */}
                    <ExportMenu
                      model="school.student"
                      userId={Number(localStorage.getItem("userId")) || 1}
                      fields={[
                        "class_.name",
                        "section.name",
                        "admission_date",
                        "first_name",
                        "parents.father_name",
                        "date_of_birth",
                        "mobile_number"
                      ]}
                      options={["csv", "excel", "pdf", "print"]}
                      tableRef={tableRef}
                      filters={buildExportFilters(keyword)}
                      disabled={loading || filteredData.length === 0}
                    />
                  </div>
                </div>
              </div>

            </form>
          </div>

          {/* Error (kept above table) */}
          {error && <div className="text-red-600 mb-4">{error}</div>}

          {/* CommonTable (handles loading & empty state internally) */}
          <div ref={tableRef} className="table-print-container">


          <CommonTable
            columns={columns}
            data={filteredData}
            loading={loading}
            className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
          />
          </div>
        </div>
      </section>
    </Stack>
  );
};

export default CollectFeesPage;
