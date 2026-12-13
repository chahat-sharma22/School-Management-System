"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/Input";
import { MdCardMembership } from "react-icons/md";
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
  generateAdmitCard
} from "@/lib/api/examination/exam-results";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

const PrintAdmitCard = () => {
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
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());

  // fallback data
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

  const handleGenerateAdmitCards = async () => {
    if (selectedStudents.size === 0) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printAdmitCard.toast.noStudentsSelected")}
          subText={t("examination.printAdmitCard.toast.selectAtLeastOne")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
  
    if (!exam) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printAdmitCard.toast.noExamSelected")}
          subText={t("examination.printAdmitCard.toast.selectExam")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
  
    setLoading(true);
    try {
      const studentIds = Array.from(selectedStudents);   
      await generateAdmitCard(studentIds, Number(exam));
  
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("examination.printAdmitCard.toast.generateSuccess")}
          subText={t("examination.printAdmitCard.toast.generateSuccessSubtext")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setSelectedStudents(new Set());
    } catch (error: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.printAdmitCard.toast.generateError")}
          subText={error.message || t("examination.printAdmitCard.toast.unexpectedError")}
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
      } catch (e) {
        setExamGroups(fallbackExamGroups);
        setSessions(fallbackSessions);
        setClasses(fallbackClasses);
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

  // handle search
  const handleSearch = async (page = 1, searchTerm?: string) => {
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
        studentId: rec["student."].id, // ✅ use student.id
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

  // live search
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

  // build table columns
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
      cell: (value: any, row: any) => (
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
    { header: t("examination.printAdmitCard.table.admissionNo"), accessor: "admissionNo", className: "text-xs text-gray-700 min-w-[120px]" },
    { header: t("examination.printAdmitCard.table.studentName"), accessor: "studentName", className: "text-xs font-medium text-gray-800 min-w-[180px]" },
    { header: t("examination.printAdmitCard.table.fatherName"), accessor: "fatherName", className: "text-xs text-gray-700" },
    { header: t("examination.printAdmitCard.table.dateOfBirth"), accessor: "dateofBirth", className: "text-xs text-gray-700" },
    { header: t("examination.printAdmitCard.table.gender"), accessor: "gender", className: "text-xs text-gray-700" },
    { header: t("examination.printAdmitCard.table.category"), accessor: "category", className: "text-xs" },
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
                {t("examination.printAdmitCard.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.printAdmitCard.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              {/* <Input
                placeholder="Search by student name"
                value={search}
                onChange={(e) => handleSearchInput(e.target.value)}
                className="w-[182px] h-10"
              /> */}
              <Button
                onClick={handleGenerateAdmitCards}
                disabled={selectedStudents.size === 0}
                className="bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white px-6 py-2 rounded flex items-center gap-2"
              >
                {loading ? t("examination.printAdmitCard.buttons.generating") : t("examination.printAdmitCard.buttons.generate")}
              </Button>
            </Flex>
          </div>
        </Flex>
        <div className="p-4">
          {/* filters */}
          <div className="bg-white rounded-lg shadow-none p-0 mb-6 w-full">
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                {/* examGroup */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("examination.printAdmitCard.form.examGroup")}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={examGroup}
                    onChange={(e) => setExamGroup(e.target.value)}
                    disabled={initialLoading || examGroups.length === 0}
                  >
                    <option value="">{t("examination.printAdmitCard.form.selectExamGroup")}</option>
                    {examGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* exam */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("examination.printAdmitCard.form.exam")}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    disabled={loading || !examGroup || exams.length === 0}
                  >
                    <option value="">{t("examination.printAdmitCard.form.selectExam")}</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* session */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("examination.printAdmitCard.form.session")}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    disabled={initialLoading || sessions.length === 0}
                  >
                    <option value="">{t("examination.printAdmitCard.form.selectSession")}</option>
                    {sessions.map((session) => (
                      <option key={session.id} value={session.id}>
                        {session.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* class */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("examination.printAdmitCard.form.class")}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    disabled={initialLoading || classes.length === 0}
                  >
                    <option value="">{t("examination.printAdmitCard.form.selectClass")}</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
                {/* section */}
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">
                    {t("examination.printAdmitCard.form.section")}
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    disabled={sectionLoading || !className || sections.length === 0}
                  >
                    <option value="">{t("examination.printAdmitCard.form.selectSection")}</option>
                    {sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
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
                    !section
                  }
                >
                  {loading ? t("examination.printAdmitCard.buttons.searching") : t("examination.printAdmitCard.buttons.search")}
                </button>
              </div>
            </form>
          </div>

          {/* table */}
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

export default PrintAdmitCard;
