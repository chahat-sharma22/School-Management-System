"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/Input";
import { MdCardMembership, MdDownload, MdEmail } from "react-icons/md";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import { trytonApiCall } from "@/lib/utils";
import {
  fetchExamGroups,
  fetchExamsByGroup,
  fetchSessions,
  fetchClasses,
  fetchSectionsByClass,
  fetchStudentsforAdmitCard,
  fetchStudentsforAdmitCardCount,
  downloadMarksheet
} from "@/lib/api/examination/exam-results";
import { fetchMarksheetTemplatesForDownload } from "@/lib/api/examination/marksheet-template";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

const PrintMarksheet = () => {
  const { t } = useTranslation();
  const [examGroup, setExamGroup] = useState<string>("");
  const [exam, setExam] = useState<string>("");
  const [session, setSession] = useState<string>("");
  const [className, setClassName] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [marksheetTemplate, setMarksheetTemplate] = useState<string>(""); // New state for template
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [examGroups, setExamGroups] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [marksheetTemplates, setMarksheetTemplates] = useState<any[]>([]); // New state for templates
  const [sectionLoading, setSectionLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());

  // Fallback data
  const fallbackClasses = [
    { id: 1, name: "Class 1" },
    { id: 2, name: "Class 2" },
  ];
  const fallbackSessions = [
    { id: 1, name: "2025-26" },
    { id: 2, name: "2024-25" },
  ];
  const fallbackSections = [
    { id: 1, name: "A" },
    { id: 2, name: "B" },
  ];
  const fallbackExamGroups = [{ id: 1, name: "General Exam (Pass / Fail)" }];
  const fallbackMarksheetTemplates = [
    { id: 1, name: "Default Template" },
    { id: 2, name: "Detailed Template" },
  ]; // New fallback for templates

  const handleBulkDownload = async () => {
    if (selectedStudents.size === 0) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printMarksheet.toast.noStudentsSelected")}
          subText={t("examination.printMarksheet.toast.selectAtLeastOne")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
  
    if (!exam) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printMarksheet.toast.noExamSelected")}
          subText={t("examination.printMarksheet.toast.selectExam")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
  
    if (!marksheetTemplate) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printMarksheet.toast.noTemplateSelected")}
          subText={t("examination.printMarksheet.toast.selectTemplate")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
  
    setLoading(true);
    try {
      const studentIds = Array.from(selectedStudents); 
  
      await downloadMarksheet(studentIds, Number(exam), Number(marksheetTemplate), false); // Pass template ID
  
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("examination.printMarksheet.toast.generateSuccess")}
          subText={t("examination.printMarksheet.toast.generateSuccessSubtext")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setSelectedStudents(new Set());
    } catch (error: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printMarksheet.toast.generateError")}
          subText={error.message || t("examination.printMarksheet.toast.unexpectedError")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  // Load initial dropdown data
  useEffect(() => {
    const loadInitialData = async () => {
      setInitialLoading(true);
      try {
        const examGroupResponse = await fetchExamGroups();
        if (Array.isArray(examGroupResponse) && examGroupResponse.length > 0) {
          setExamGroups(examGroupResponse);
        } else {
          setExamGroups(fallbackExamGroups);
          setExamGroup(fallbackExamGroups[0].id.toString());
        }

        const sessionResponse = await fetchSessions();
        if (Array.isArray(sessionResponse) && sessionResponse.length > 0) {
          setSessions(sessionResponse);
        } else {
          setSessions(fallbackSessions);
          setSession(fallbackSessions[0].id.toString());
        }

        const classesResponse = await fetchClasses();
        if (Array.isArray(classesResponse) && classesResponse.length > 0) {
          setClasses(classesResponse);
        } else {
          setClasses(fallbackClasses);
          setClassName(fallbackClasses[0].id.toString());
        }

        const templateResponse = await fetchMarksheetTemplatesForDownload(); // Fetch templates
        if (Array.isArray(templateResponse) && templateResponse.length > 0) {
          setMarksheetTemplates(templateResponse);
        } else {
          setMarksheetTemplates(fallbackMarksheetTemplates);
          setMarksheetTemplate(fallbackMarksheetTemplates[0].id.toString());
        }
      } catch (e) {
        setExamGroups(fallbackExamGroups);
        setSessions(fallbackSessions);
        setClasses(fallbackClasses);
        setMarksheetTemplates(fallbackMarksheetTemplates); // Set fallback templates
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
        try {
          const examData = await fetchExamsByGroup(Number(examGroup));
          setExams(examData || []);
          setExam("");
        } catch {
          setExams([]);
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
          setSections(uniqueSections.length > 0 ? uniqueSections : fallbackSections);
        } catch {
          setSections(fallbackSections);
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

  // Handle search
  const handleSearch = async (page = 1, searchTerm?: string) => {
    if (!marksheetTemplate) return; // Prevent search without template
    setLoading(true);
    try {
      const offset = (page - 1) * pageSize;
      const response = await fetchStudentsforAdmitCard({
        examId: Number(exam),
        examGroupId: Number(examGroup),
        sessionId: Number(session),
        classId: Number(className),
        sectionId: Number(section),
        offset,
        limit: pageSize,
        searchTerm: searchTerm ?? search,
      });
      const count = await fetchStudentsforAdmitCardCount({
        examId: Number(exam),
        examGroupId: Number(examGroup),
        sessionId: Number(session),
        classId: Number(className),
        sectionId: Number(section),
        searchTerm: searchTerm ?? search,
      });
      setTotalItems(count);

      const resultsArray = response.map((rec: any) => ({
        studentId: rec["student."].id,
        admissionNo: rec["student."].admission_no,
        studentName: rec["student."].first_name,
        fatherName: rec["student."]["parents."][0]?.father_name || "-",
        dateofBirth: rec["student."].date_of_birth
          ? `${rec["student."].date_of_birth.year}-${String(rec["student."].date_of_birth.month).padStart(2, "0")}-${String(rec["student."].date_of_birth.day).padStart(2, "0")}`
          : "-",
        gender: rec["student."].gender,
        category: rec["student."]["category."]?.name || "-",
      }));
      setResults(resultsArray);
      setCurrentPage(page);
    } catch (e) {
      console.error("Error fetching results:", e);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Live search
  const handleSearchInput = async (value: string) => {
    setSearch(value);
    if (!(examGroup && exam && session && className && section && marksheetTemplate)) return; // Include template in condition
    setSearching(true);
    try {
      await handleSearch(1, value);
    } finally {
      setSearching(false);
    }
  };

  // Build table columns
  const columns: any[] = [
    {
      header: (
        <input
          type="checkbox"
          className="w-4 h-4 accent-[#4E99AD] cursor-pointer"
          onChange={(e) => {
            if (e.target.checked) {
              const allStudentIds = results.map((r: any) => r.studentId);
              setSelectedStudents(new Set(allStudentIds));
            } else {
              setSelectedStudents(new Set());
            }
          }}
          checked={selectedStudents.size === results.length && results.length > 0}
        />
      ),
      accessor: "checkbox",
      className: "text-xs text-gray-700 min-w-[10px]",
      cell: (value: any, row:any) => (
        <input
          type="checkbox"
          className="w-4 h-4 accent-[#4E99AD] cursor-pointer"
          checked={selectedStudents.has(row.studentId)}
          onChange={(e) => {
            setSelectedStudents((prevSelected) => {
              const newSelected = new Set(prevSelected);
              if (e.target.checked) {
                newSelected.add(row.studentId);
              } else {
                newSelected.delete(row.studentId);
              }
              return newSelected;
            });
          }}
        />
      ),
    },
    { header: t("examination.printMarksheet.table.admissionNo"), accessor: "admissionNo", className: "text-xs text-gray-700 min-w-[120px]" },
    { header: t("examination.printMarksheet.table.studentName"), accessor: "studentName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
    { header: t("examination.printMarksheet.table.fatherName"), accessor: "fatherName", className: "text-xs text-gray-700" },
    { header: t("examination.printMarksheet.table.dateOfBirth"), accessor: "dateofBirth", className: "text-xs text-gray-700" },
    { header: t("examination.printMarksheet.table.gender"), accessor: "gender", className: "text-xs text-gray-700" },
    { header: t("examination.printMarksheet.table.category"), accessor: "category", className: "text-xs" },
    {
  header: t("examination.printMarksheet.table.action"),
  accessor: "action",
  className: "text-xs text-gray-700 min-w-[120px]",
  cell: (value: any, row: any) => (
    <div className="flex gap-2">
      {/* Download Icon */}
      <MdDownload
        className="cursor-pointer text-[#4E99AD] hover:text-[#4E99AD]/80"
        size={20}
        onClick={async () => {
          try {
            setLoading(true);
            await downloadMarksheet([row.studentId], Number(exam), Number(marksheetTemplate), false);
            toast.custom((toastId) => (
              <Toast
                type="success"
                message={t("examination.printMarksheet.toast.downloadSuccess")}
                subText={t("examination.printMarksheet.toast.downloadSuccessSubtext", { name: row.studentName })}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          } catch (error: any) {
            toast.custom((toastId) => (
              <Toast
                type="error"
                message={t("examination.printMarksheet.toast.downloadError")}
                subText={error.message || t("examination.printMarksheet.toast.unexpectedError")}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          } finally {
            setLoading(false);
          }
        }}
      />

      {/* Email Icon */}
      <MdEmail
        className="cursor-pointer text-green-600 hover:text-green-800"
        size={20}
        onClick={async () => {
          try {
            setLoading(true);
            await downloadMarksheet([row.studentId], Number(exam), Number(marksheetTemplate), true);
            toast.custom((toastId) => (
              <Toast
                type="success"
                message={t("examination.printMarksheet.toast.emailSuccess")}
                subText={t("examination.printMarksheet.toast.emailSuccessSubtext", { name: row.studentName })}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          } catch (error: any) {
            toast.custom((toastId) => (
              <Toast
                type="error"
                message={t("examination.printMarksheet.toast.emailError")}
                subText={error.message || t("examination.printMarksheet.toast.unexpectedError")}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          } finally {
            setLoading(false);
          }
        }}
      />
    </div>
  ),
}
];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdCardMembership size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.printMarksheet.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.printMarksheet.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              <Button
                onClick={handleBulkDownload}
                disabled={selectedStudents.size === 0}
                className="bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white px-6 py-2 rounded flex items-center gap-2"
              >
                {loading ? t("examination.printMarksheet.buttons.downloading") : t("examination.printMarksheet.buttons.bulkDownload")}
              </Button>
            </Flex>
          </div>
        </Flex>
        <div className="p-4">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                {/* Exam Group */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.examGroup")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={examGroup}
                    onChange={(e) => setExamGroup(e.target.value)}
                    disabled={initialLoading || examGroups.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectExamGroup")}</option>
                    {examGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Exam */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.exam")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    disabled={loading || !examGroup || exams.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectExam")}</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Session */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.session")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    disabled={initialLoading || sessions.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectSession")}</option>
                    {sessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Class */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.class")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    disabled={initialLoading || classes.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectClass")}</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Section */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.section")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    disabled={sectionLoading || !className || sections.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectSection")}</option>
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Marksheet Template */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.printMarksheet.form.marksheetTemplate")}</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={marksheetTemplate}
                    onChange={(e) => setMarksheetTemplate(e.target.value)}
                    disabled={initialLoading || marksheetTemplates.length === 0}
                  >
                    <option value="">{t("examination.printMarksheet.form.selectMarksheetTemplate")}</option>
                    {marksheetTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="bg-[#4E99AD] text-white px-6 py-2 rounded"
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
                    !section ||
                    !marksheetTemplate
                  }
                >
                  {loading ? t("examination.printMarksheet.buttons.searching") : t("examination.printMarksheet.buttons.search")}
                </button>
              </div>
            </form>
          </div>

          {/* Table */}
          <div className="w-full overflow-x-auto">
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
      </section>
    </Stack>
  );
};

export default PrintMarksheet;