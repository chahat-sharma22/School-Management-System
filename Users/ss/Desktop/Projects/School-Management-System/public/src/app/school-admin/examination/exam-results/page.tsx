"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import {
  fetchExamGroups,
  fetchExamsByGroup,
  fetchSessions,
  fetchClasses,
  fetchSectionsByClass,
  fetchExamResults,
  fetchExamResultsCount,
} from "@/lib/api/examination/exam-results";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

const ExamResultsPage = () => {
  const { t } = useTranslation();
  const [examGroup, setExamGroup] = useState<string>("");
  const [exam, setExam] = useState<string>("");
  const [session, setSession] = useState<string>("");
  const [className, setClassName] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [examGroups, setExamGroups] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;
  const tableRef = useRef<HTMLDivElement>(null);

  // Load initial dropdown data (exam groups, sessions, classes)
  useEffect(() => {
    const loadInitialData = async () => {
      setInitialLoading(true);
      try {
        const examGroupResponse = await fetchExamGroups();
        if (Array.isArray(examGroupResponse) && examGroupResponse.length > 0) {
          setExamGroups(examGroupResponse);
        } else {
          console.warn("No exam groups found");
          toast.custom((toastId) => (
            <Toast
              type="warning"
              message={t("examination.examResults.toast.noExamGroupsFound")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }

        const sessionResponse = await fetchSessions();
        if (Array.isArray(sessionResponse) && sessionResponse.length > 0) {
          setSessions(sessionResponse);
        } else {
          console.warn("No sessions found");
          toast.custom((toastId) => (
            <Toast
              type="warning"
              message={t("examination.examResults.toast.noSessionsFound")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }

        const classesResponse = await fetchClasses();
        if (Array.isArray(classesResponse) && classesResponse.length > 0) {
          setClasses(classesResponse);
        } else {
          console.warn("No classes found");
          toast.custom((toastId) => (
            <Toast
              type="warning"
              message={t("examination.examResults.toast.noClassesFound")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }
      } catch (e: any) {
        console.error("Error loading initial data:", e);
      } finally {
        setInitialLoading(false);
      }
    };
    loadInitialData();
  }, []);

  // Load exams when examGroup changes
  useEffect(() => {
    if (examGroup) {
      const loadExams = async () => {
        setLoading(true);
        try {
          const examData = await fetchExamsByGroup(Number(examGroup));
          if (Array.isArray(examData) && examData.length > 0) {
            setExams(examData);
            setExam("");
          } else {
            console.warn("No exams found for examGroup:", examGroup);
            setExams([]);
            setExam("");
            toast.custom((toastId) => (
              <Toast
                type="warning"
                message={t("examination.examResults.toast.noExamsFound")}
                subText={t("examination.examResults.toast.selectDifferentExamGroup")}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          }
        } catch (e: any) {
          console.error("Error fetching exams:", e);
          setExams([]);
          setExam("");
        } finally {
          setLoading(false);
        }
      };
      loadExams();
    } else {
      setExams([]);
      setExam("");
    }
  }, [examGroup]);

  // Load sections when className changes
  useEffect(() => {
    if (className) {
      const loadSections = async () => {
        setSectionLoading(true);
        try {
          const uniqueSections = await fetchSectionsByClass(Number(className));
          if (uniqueSections.length > 0) {
            setSections(uniqueSections);
          } else {
            console.warn("No sections found for class:", className);
            setSections([]);
            toast.custom((toastId) => (
              <Toast
                type="warning"
                message={t("examination.examResults.toast.noSectionsFound")}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          }
        } catch (e: any) {
          console.error("Error fetching sections:", e);
          setSections([]);
        } finally {
          setSectionLoading(false);
        }
      };
      loadSections();
    } else {
      setSections([]);
      setSection("");
    }
  }, [className]);

  const [columns, setColumns] = useState<any>([
    { header: t("examination.examResults.table.admissionNo"), accessor: "admissionNo", className: "text-xs text-gray-700 min-w-[120px]" },
    { header: t("examination.examResults.table.rollNumber"), accessor: "rollNumber", className: "text-xs text-gray-700 min-w-[120px]" },
    { header: t("examination.examResults.table.studentName"), accessor: "studentName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
    { header: t("examination.examResults.table.grandTotal"), accessor: "grandTotal", className: "text-xs text-gray-700" },
    { header: t("examination.examResults.table.percent"), accessor: "percentage", className: "text-xs text-gray-700" },
    { header: t("examination.examResults.table.rank"), accessor: "rank", className: "text-xs text-gray-700" },
    { header: t("examination.examResults.table.result"), accessor: "result", className: "text-xs" },
  ]);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (exam) {
      filters.push(
        ["exam", "=", Number(exam)],
        ["exam_group", "=", Number(examGroup)],
        ["exam_group.exam.session", "=", Number(session)],
        ["student.class_", "=", Number(className)],
        ["student.section", "=", Number(section)]
      );
    }

    if (search) {
      filters.push(["student.first_name", "ilike", `%${search}%`]);
    }

    return filters;
  };

  const handleSearch = async (page = 1, searchTerm?: string) => {
    setLoading(true);
    try {
      const offset = (page - 1) * pageSize;
      const response = await fetchExamResults({
        examId: Number(exam),
        examGroupId: Number(examGroup),
        sessionId: Number(session),
        classId: Number(className),
        sectionId: Number(section),
        offset,
        limit: pageSize,
        searchTerm: searchTerm ?? search,
      });
      const count = await fetchExamResultsCount({
        examId: Number(exam),
        examGroupId: Number(examGroup),
        sessionId: Number(session),
        classId: Number(className),
        sectionId: Number(section),
        searchTerm: searchTerm ?? search,
      });
      setTotalItems(count);

      const subjectMeta = new Map<number, { name: string; min: number | string; max: number | string }>();
      response.forEach((rec: any) => {
        (rec["lines."] || []).forEach((ln: any) => {
          const sid = ln["subject."]?.id;
          const sname = ln["subject."]?.name;
          if (!sid || !sname) return;
          if (!subjectMeta.has(sid)) {
            subjectMeta.set(sid, { name: sname, min: ln.min_marks ?? "-", max: ln.max_marks ?? "-" });
          }
        });
      });

      const subjects = Array.from(subjectMeta.entries()).map(([id, meta]) => ({ id, ...meta }));

      const resultsArray = response.map((rec: any) => {
        const row: any = {
          admissionNo: rec["student."].admission_no,
          rollNumber: rec["student."].roll_number,
          studentName: rec["student."].first_name,
          grandTotal: rec.grand_total ?? 0,
          percentage: rec.percent ?? 0,
          rank: rec.rank ?? 0,
          result: rec.result || "-",
        };
        subjects.forEach((s) => {
          const line = (rec["lines."] || []).find((ln: any) => ln["subject."]?.id === s.id);
          row[s.name.toLowerCase()] = line ? line.marks ?? "-" : "-";
        });
        return row;
      });

      setResults(resultsArray);
      setCurrentPage(page);

      const dynamicColumns = subjects.map((s) => ({
        header: `${s.name} (${s.min}/${s.max})`,
        accessor: s.name.toLowerCase(),
        className: "text-xs text-gray-700",
      }));
      setColumns([
        { header: t("examination.examResults.table.admissionNo"), accessor: "admissionNo", className: "text-xs text-gray-700 min-w-[120px]" },
        { header: t("examination.examResults.table.rollNumber"), accessor: "rollNumber", className: "text-xs text-gray-700 min-w-[120px]" },
        { header: t("examination.examResults.table.studentName"), accessor: "studentName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
        ...dynamicColumns,
        { header: t("examination.examResults.table.grandTotal"), accessor: "grandTotal", className: "text-xs text-gray-700" },
        { header: t("examination.examResults.table.percent"), accessor: "percentage", className: "text-xs text-gray-700" },
        { header: t("examination.examResults.table.rank"), accessor: "rank", className: "text-xs text-gray-700" },
        { header: t("examination.examResults.table.result"), accessor: "result", className: "text-xs" },
      ]);
    } catch (e: any) {
      console.error("Error fetching results:", e);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchInput = async (value: string) => {
    setSearch(value);
    if (!(examGroup && exam && session && className && section)) return;
    setSearching(true);
    try {
      await handleSearch(1, value);
    } finally {
      setSearching(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#4E99AD" fillOpacity="0.15" />
                <path
                  d="M12 13.5c2.485 0 4.5-2.015 4.5-4.5S14.485 4.5 12 4.5 7.5 6.515 7.5 9s2.015 4.5 4.5 4.5Zm0 1.5c-2.97 0-9 1.485-9 4.5V21h18v-1.5c0-3.015-6.03-4.5-9-4.5Z"
                  fill="#4E99AD"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.examResults.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.examResults.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              <Input
                placeholder={t("examination.examResults.searchPlaceholder")}
                value={search}
                onChange={(e) => handleSearchInput(e.target.value)}
                className="w-[182px] h-10"
              />
              <span>
                <ExportMenu
                  model="school.result"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "student.admission_no",
                    "student.roll_number",
                    "student.first_name",
                    "grand_total",
                    "percent",
                    "rank",
                    "result",
                    "lines.subject.name",
                  ]}
                  filters={buildExportFilters()}
                  disabled={loading || totalItems === 0}
                  fileName="result"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                />
              </span>
            </Flex>
          </div>
        </Flex>

        <div className="p-4">
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examResults.form.examGroup")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={examGroup}
                    onChange={(e) => setExamGroup(e.target.value)}
                    disabled={initialLoading || examGroups.length === 0}
                  >
                    <option value="">{t("examination.examResults.form.selectExamGroup")}</option>
                    {examGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examResults.form.exam")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    disabled={loading || !examGroup || exams.length === 0}
                  >
                    <option value="">{t("examination.examResults.form.selectExam")}</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examResults.form.session")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    disabled={initialLoading || sessions.length === 0}
                  >
                    <option value="">{t("examination.examResults.form.selectSession")}</option>
                    {sessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examResults.form.class")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    disabled={initialLoading || classes.length === 0}
                  >
                    <option value="">{t("examination.examResults.form.selectClass")}</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examResults.form.section")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    disabled={sectionLoading || !className || sections.length === 0}
                  >
                    <option value="">{t("examination.examResults.form.selectSection")}</option>
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white px-6 py-2 rounded flex items-center gap-2"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSearch(1);
                  }}
                  disabled={
                    loading ||
                    sectionLoading ||
                    initialLoading ||
                    !examGroup ||
                    !exam ||
                    !session ||
                    !className ||
                    !section
                  }
                >
                  {loading ? t("examination.examResults.form.searching") : t("examination.examResults.form.search")}
                </button>
              </div>
            </form>
          </div>
          <div className="w-full overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={results}
              loading={loading || searching}
              pageSize={pageSize}
              totalItems={totalItems}
              currentPage={currentPage}
              onPageChange={(p) => handleSearch(p)}
              className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
            />
            </div>
          </div>
        </div>
      </section>
    </Stack>
  );
};

export default ExamResultsPage;
