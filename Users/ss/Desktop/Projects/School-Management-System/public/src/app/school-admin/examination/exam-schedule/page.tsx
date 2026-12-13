"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import CommonTable from "@/components/ui/CommonTable";
import toast from 'react-hot-toast';
import Toast from "@/components/ui/Toast";
import { getExamGroups, getExamsByGroup, getExamSubjectsCount, getExamSubjects } from "@/lib/api/examination/exam-schedule";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getCurrentTenantId } from "@/lib/utils";

const ExamSchedulePage = () => {
  const { t } = useTranslation();
  const [examGroup, setExamGroup] = useState<string>("");
  const [exam, setExam] = useState<string>("");
  const [examGroups, setExamGroups] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [scheduleData, setScheduleData] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const itemsPerPage = 20;
  const tableRef = useRef<HTMLDivElement>(null);

  // Fallback data for testing if APIs fail
  const fallbackExamGroups = [{ id: 1, name: "General Exam (Pass / Fail)" }];

  // Load initial dropdown data (exam groups)
  useEffect(() => {
    const loadInitialData = async () => {
      setInitialLoading(true);
      try {
        const examGroupResponse = await getExamGroups();
        if (Array.isArray(examGroupResponse) && examGroupResponse.length > 0) {
          setExamGroups(examGroupResponse);
        } else {
          console.warn("No exam groups found");
          setExamGroups(fallbackExamGroups);
          toast.custom((toastId) => (
            <Toast
              type="warning"
              message={t("examination.examSchedule.toast.noExamGroupsFound")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }
      } catch (e: any) {
        console.error("Error loading initial data:", e);
        setExamGroups(fallbackExamGroups);
      } finally {
        setInitialLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (examGroup) {
      const loadExams = async () => {
        try {
          const examData = await getExamsByGroup(Number(examGroup));
          if (Array.isArray(examData) && examData.length > 0) {
            setExams(examData);
          } else {
            console.warn("No exams found for examGroup:", examGroup);
            setExams([]);
            setExam("");
            toast.custom((toastId) => (
              <Toast
                type="warning"
                message={t("examination.examSchedule.toast.noExamsFound")}
                subText={t("examination.examSchedule.toast.selectDifferentExamGroup")}
                onClose={() => toast.dismiss(toastId.id)}
              />
            ));
          }
        } catch (e: any) {
          console.error("Error fetching exams:", e);
          setExams([]);
          setExam("");
        }
      };
      loadExams();
    } else {
      setExams([]);
      setExam("");
    }
  }, [examGroup]);


  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;  

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (exam) {
      filters.push(
        ["exam", "=", Number(exam)]
      );
    }

    if (search) {
      filters.push(["subject.name", "ilike", `%${search}%`],
        ["duration", "ilike", `%${search}%`],
        ["room_no", "ilike", `%${search}%`],
        ...(isNaN(Number(search)) ? [] : [["marks_min", "=", Number(search)]]),
        ...(isNaN(Number(search)) ? [] : [["credit_hours", "=", Number(search)]]),
        ...(isNaN(Number(search)) ? [] : [["marks_max", "=", Number(search)]]),);
    }

    return filters;
  };

  // Handle search input change with searching state
  const handleSearchInputChange = async (value: string) => {
    setSearchTerm(value);
    
    if (!examGroup || !exam) {
      return;
    }
    
    if (value.trim() === "") {
      // If search is cleared, show all data for selected exam
      setSearching(true);
      try {
        const totalCount = await getTotalCount("");
        setTotalItems(totalCount);
        
        const response = await getExamSubjects(Number(exam), 0, itemsPerPage, "");
        
        if (Array.isArray(response) && response.length > 0) {
          setScheduleData(response);
          setCurrentPage(1);
        } else {
          setScheduleData([]);
        }
      } catch (e: any) {
        console.error("Error loading all data:", e);
        setScheduleData([]);
        setTotalItems(0);
      } finally {
        setSearching(false);
      }
      return;
    }
    
    setSearching(true);
    try {
      const totalCount = await getTotalCount(value);
      setTotalItems(totalCount);
      
      const response = await getExamSubjects(Number(exam), 0, itemsPerPage, value);
      
      if (Array.isArray(response) && response.length > 0) {
        setScheduleData(response);
        setCurrentPage(1);
      } else {
        setScheduleData([]);
      }
    } catch (e: any) {
      console.error("Error during search:", e);
      setScheduleData([]);
      setTotalItems(0);
    } finally {
      setSearching(false);
    }
  };

  const getTotalCount = async (searchValue?: string) => {
    try {
      const searchTermToUse = searchValue !== undefined ? searchValue : searchTerm;
      return await getExamSubjectsCount(Number(exam), searchTermToUse);
    } catch (e: any) {
      console.error("Error getting count:", e);
      return 0;
    }
  };

  const handleSearch = async (page = 1) => {
    setLoading(true);
    try {
      if (!examGroup || !exam) {
        toast.custom((toastId) => (
          <Toast
            type="warning"
            message={t("examination.examSchedule.toast.selectBoth")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        setLoading(false);
        return;
      }
      
      // Get total count first
      const totalCount = await getTotalCount();
      setTotalItems(totalCount);
      
      const offset = (page - 1) * itemsPerPage;
      const response = await getExamSubjects(Number(exam), offset, itemsPerPage, searchTerm);
      
      if (Array.isArray(response) && response.length > 0) {
        setScheduleData(response);
        setCurrentPage(page);
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.examSchedule.toast.searchCompleted")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        setScheduleData([]);
        toast.custom((toastId) => (
          <Toast
            type="warning"
            message={t("examination.examSchedule.toast.noScheduleDataFound")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    } catch (e: any) {
      console.error("Error during search:", e);
      setScheduleData([]);
      setTotalItems(0);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examSchedule.toast.fetchError")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="12" fill="#4E99AD" fillOpacity="0.15"/>
                <path d="M12 13.5c2.485 0 4.5-2.015 4.5-4.5S14.485 4.5 12 4.5 7.5 6.515 7.5 9s2.015 4.5 4.5 4.5Zm0 1.5c-2.97 0-9 1.485-9 4.5V21h18v-1.5c0-3.015-6.03-4.5-9-4.5Z" fill="#4E99AD"/>
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.examSchedule.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.examSchedule.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <Flex gap={4} className="items-end">
              <Input
                placeholder={t("examination.examSchedule.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                className="w-[182px] h-10"
              />
              <span>
                <ExportMenu
                  model="school.exam.subject"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["subject","date","start_time","duration","credit_hours","room_no","marks_max","marks_min","subject.name"]}
                  filters={buildExportFilters(searchTerm)}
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
            <div className="text-lg font-semibold mb-2">{t("examination.examSchedule.selectCriteria")}</div>
            <form onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-wrap gap-6 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examSchedule.form.examGroup")} <span className="text-red-600">*</span></label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={examGroup}
                    onChange={(e) => setExamGroup(e.target.value)}
                    disabled={initialLoading || examGroups.length === 0}
                  >
                    <option value="">{t("examination.examSchedule.form.select")}</option>
                    {examGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[220px]">
                  <label className="block font-medium mb-1">{t("examination.examSchedule.form.exam")} <span className="text-red-600">*</span></label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] bg-white"
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    disabled={loading || !examGroup || exams.length === 0}
                  >
                    <option value="">{t("examination.examSchedule.form.select")}</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  onClick={() => handleSearch(1)}
                  disabled={initialLoading || !examGroup || !exam}
                  className="px-6 py-2"
                >
                  {t("examination.examSchedule.form.search")}
                </Button>
              </div>
            </form>
          </div>
          <div className="w-full overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={[
                { header: t("examination.examSchedule.table.subject"), accessor: "name", className: "text-xs text-gray-700 min-w-[150px]" },
                { header: t("examination.examSchedule.table.date"), accessor: "date_from", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.startTime"), accessor: "start_time", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.duration"), accessor: "duration", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.roomNo"), accessor: "room_no", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.marksMax"), accessor: "max_marks", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.marksMin"), accessor: "min_marks", className: "text-xs text-gray-700 min-w-[120px]" },
                { header: t("examination.examSchedule.table.creditHours"), accessor: "credit_hours", className: "text-xs text-gray-700 min-w-[120px]" },
              ]}
              data={scheduleData}
              loading={loading || searching}
              pageSize={itemsPerPage}
              totalItems={totalItems}
              currentPage={currentPage}
              onPageChange={(page) => handleSearch(page)}
              className="min-w-[900px] divide-y divide-gray-200 text-xs sm:text-sm"
            />
           </div>
          </div>
        </div>
      </section>
    </Stack>
  );
};

export default ExamSchedulePage;