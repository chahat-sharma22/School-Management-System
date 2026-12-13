"use client";

import React, { useEffect, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { PiStudentFill } from "react-icons/pi";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import ExportMenu from "@/components/ui/ExportMenu";
import { fetchAlumniReport, fetchPassOutSessions } from "@/lib/api/report/alumni";
import { useTranslation } from "react-i18next";

interface Alumni {
  admissionNo: string;
  studentName: string;
  classSection: string;
  gender: string;
  currentEmail: string;
  dob: string
  currentAddress: string;
  occupation: string;
  currentPhone: string;
}

const AlumniReport = () => {
  const { t } = useTranslation();
  const [classOptions, setClassOptions] = useState<{ label: string; value: number; sections: {}[] }[]>([]);
  const [sectionOptions, setSectionOptions] = useState<{ label: string; value: number }[]>([]);
  const [passOutSessionOptions, setPassOutSessionOptions] = useState<{ label: string; value: number }[]>([]);

  const [selectedClass, setSelectedClass] = useState<number | "">("");
  const [selectedSection, setSelectedSection] = useState<number | 0>(0);
  const [selectedPassOutSession, setSelectedPassOutSession] = useState<number | 0>(0);
  const [alumnies, setAlumnies] = useState<any[]>([]);
  const [searchMade, setSearchMade] = useState({
    isClassEmpty: false,
    isPassOutSessionEmpty: false,
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const tableRef = React.useRef<HTMLDivElement>(null);

  // Fetch class and Pass Out Session data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const classes = await fetchClasses();
        const mappedClasses =
          classes?.map((cls: any) => ({
            label: cls.name,
            value: cls.id,
            sections: cls.sections || []
          })) || [];
        setClassOptions(mappedClasses);

        const passOutSession = await fetchPassOutSessions();
        const mappedPassOutSession = passOutSession.map((session: any) => ({
          label: session?.session || null,
          value: session?.id || null
        }))

        setPassOutSessionOptions(mappedPassOutSession)
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (!selectedClass || !selectedPassOutSession) return;
      searchHandler();
    }, 1000);
    return () => clearTimeout(delayDebounce);
  }, [search]);

  // Fetch sections for selected class
  const getSection = async (classId: any) => {
    setSelectedClass(classId);
    const sections = await fetchSections([classId]);
    const mappedSection =
      sections?.[0]?.["sections."]?.map((s: any) => ({
        label: s.name,
        value: s.id
      })) || [];
    setSectionOptions(mappedSection);
  };

  // Handle search click
  const searchHandler = () => {
    const getAlumniList = async () => {
      if (!selectedPassOutSession) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("reports.alumni.messages.unableToSearch")}
            subText={t("reports.alumni.messages.selectPassOutSessionToProceed")}
          />
        ));
        setSearchMade({ isClassEmpty: false, isPassOutSessionEmpty: true });
        return;
      } else if (!selectedClass) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("reports.alumni.messages.unableToSearch")}
            subText={t("reports.alumni.messages.selectClassToProceed")}
          />
        ));
        setSearchMade({ isClassEmpty: true, isPassOutSessionEmpty: false });
        return;
      } else {
        setSearchMade({ isClassEmpty: false, isPassOutSessionEmpty: false });
      }
      try {
        const alumniList = await fetchAlumniReport(
          selectedPassOutSession,
          selectedClass,
          selectedSection,
          search
        )

        if (alumniList.data.length === 0) {
          toast.custom((tItem) => (
            <Toast type="info" message={t("reports.alumni.messages.noAlumniFound")} subText={t("reports.alumni.messages.tryDifferentCriteria")} />
          ));
        }

        const mappedAlumni = (alumniList.data || []).map((alumni: any) => ({
          admissionNo: alumni.admission_no,
          studentName: alumni.student_name,
          classSection: alumni.class,
          gender: alumni.gender,
          currentEmail: alumni.current_email,
          dob: alumni.date_of_birth,
          currentAddress: alumni.current_address,
          occupation: alumni.occupation,
          currentPhone: alumni.current_phone
        }));
        setAlumnies(mappedAlumni);
        setTotalItems(alumniList.total_count || 0);
      } catch (error) {
        console.error("Error fetching Alumni list:", error);
      }
    };

    getAlumniList();
  };

  const columns: Column<Alumni>[] = [
    { header: t("reports.alumni.table.columns.admissionNo"), accessor: "admissionNo" },
    { header: t("reports.alumni.table.columns.studentName"), accessor: "studentName" },
    { header: t("reports.alumni.table.columns.classSection"), accessor: "classSection" },
    { header: t("reports.alumni.table.columns.gender"), accessor: "gender" },
    { header: t("reports.alumni.table.columns.currentEmail"), accessor: "currentEmail" },
    { header: t("reports.alumni.table.columns.dateOfBirth"), accessor: "dob" },
    { header: t("reports.alumni.table.columns.currentAddress"), accessor: "currentAddress" },
    { header: t("reports.alumni.table.columns.occupation"), accessor: "occupation" },
    { header: t("reports.alumni.table.columns.currentPhone"), accessor: "currentPhone" }
  ];

  const handleSearchChange = (event: any) => {
    if (!searchMade.isClassEmpty && !searchMade.isPassOutSessionEmpty) {
      setSearch(event.target.value);
    } else {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("reports.alumni.messages.unableToSearch")}
          subText={t("reports.alumni.messages.selectClassAndSectionToProceed")}
        />
      ));
    }
  };
  const searchHandlerWithPage = (page: number, size: number) => {
    if (!selectedClass || !selectedPassOutSession) return;

    const getAlumniList = async () => {
      setLoading(true);
      try {
        const alumniList = await fetchAlumniReport(
          selectedClass,
          selectedSection,
          selectedPassOutSession,
          //   page || 1,
          //   size || 10,
          search.trim() || ""
        );
        const mappedAlumni = (alumniList.data || []).map((alumni: any) => ({
          admissionNo: alumni.admission_no,
          studentName: alumni.student_name,
          classSection: alumni.class,
          gender: alumni.gender,
          currentEmail: alumni.current_email,
          dob: alumni.date_of_birth,
          currentAddress: alumni.current_address,
          occupation: alumni.occupation,
          currentPhone: alumni.current_phone
        }));

        setAlumnies(mappedAlumni);
        setTotalItems(alumniList.total_count || 0);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error fetching Alumni list:", error);
      } finally {
        setLoading(false);
      }
    };

    getAlumniList();
  };

  const buildExportFilters = (search: string): any[] => {
    const filters: any[] = [];

    if (selectedClass) {
      filters.push(["class_id", "=", Number(selectedClass)])
    }
    if (selectedSection) {
      filters.push(["section_id", "=", Number(selectedSection)])
    }
    if (selectedPassOutSession) {
      filters.push(["pass_out_session_id", "=", Number(selectedPassOutSession)])
    }
    if (search) {
      filters.push(["search_text", "=", String(search)])
    }

    return filters;
  };

  return (
    <>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full mb-4">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("reports.alumni.selectCriteria")}</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          {/* Select Pass Out Session */}
          <FormField label={t("reports.alumni.filters.selectPassOutSession")} className="flex-1" required>
            <FormInput
              type="select"
              name="selectPassOutSession"
              value={selectedPassOutSession}
              onChange={(value: any) => setSelectedPassOutSession(value)}
              placeholder={t("reports.alumni.filters.selectPassOutSession")}
              options={passOutSessionOptions}
            />
            {searchMade.isPassOutSessionEmpty && <div className="text-red-500 text-xs mt-1">{t("reports.alumni.filters.passOutSessionRequired")}</div>}
          </FormField>
          {/* Select Class */}
          <FormField label={t("reports.alumni.filters.selectClass")} className="flex-1" required>
            <FormInput
              type="select"
              name="selectClass"
              value={selectedClass}
              onChange={(value) => getSection(value)}
              placeholder={t("reports.alumni.filters.selectClass")}
              options={classOptions}
            />
            {searchMade.isClassEmpty && <div className="text-red-500 text-xs mt-1">{t("reports.alumni.filters.classRequired")}</div>}
          </FormField>

          {/* Select Section */}
          <FormField label={t("reports.alumni.filters.selectSection")} className="flex-1">
            <FormInput
              type="select"
              name="selectSection"
              value={selectedSection}
              onChange={(value: any) => setSelectedSection(value)}
              placeholder={t("reports.alumni.filters.selectSection")}
              options={sectionOptions}
            />
          </FormField>
        </div>

        <div className="flex items-center justify-end mt-4">
          <button
            className="bg-[#4E99AD] flex justify-end text-white px-4 py-1.5 rounded hover:bg-[#4E99AD]"
            type="button"
            onClick={searchHandler}
          >
            {t("reports.alumni.button.search")}
          </button>
        </div>
      </section>
      <section className="mt-4 max-w-screen-2xl w-full">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            {/* Left: Icon + Title + Subtitle */}
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <PiStudentFill size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t("reports.alumni.table.title")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("reports.alumni.table.subtitle")}</p>
              </div>
            </div>

            {/* Right: Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("reports.alumni.table.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.alumni.reports"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[]}
                fileName="Alumni"
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || totalItems === 0}
                customMethod="get_alumni_report"
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={alumnies}
              loading={loading}
              loadingText={t("reports.alumni.table.loadingText")}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(page) => {
                setCurrentPage(page);
                searchHandlerWithPage(page, pageSize);
              }}
              onPageSizeChange={(size) => {
                setPageSize(size);
                searchHandlerWithPage(1, size);
              }}
              key={`hostel-report-table-${alumnies.length}`}
            />
          </div>
        </div>
      </section>

    </>
  );
};

export default AlumniReport;
