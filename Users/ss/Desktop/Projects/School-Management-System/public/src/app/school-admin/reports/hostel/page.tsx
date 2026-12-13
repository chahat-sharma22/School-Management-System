"use client";

import React, { useEffect, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { FaBed } from "react-icons/fa6";
import { hostelList } from "@/lib/api/hostel/hostel";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { getHostelReport } from "@/lib/api/report/hostel";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

interface HostelStudent {
  admissionNo: string;
  classSection: string;
  costPerBed: number;
  guardianPhone: string;
  hostelName: string;
  studentName: string;
  mobileNumber: string;
  roomNumber: string;
  roomType: string;
}

const HostelReport = () => {
  const { t } = useTranslation();
  const [classOptions, setClassOptions] = useState<
    { label: string; value: number; sections: {}[] }[]
  >([]);
  const [sectionOptions, setSectionOptions] = useState<
    { label: string; value: number }[]
  >([]);
  const [hostelOptions, setHostelOptions] = useState<
    { label: string; value: number }[]
  >([]);

  const [selectedClass, setSelectedClass] = useState<number | "">("");
  const [selectedSection, setSelectedSection] = useState<number | "">("");
  const [selectedHostel, setSelectedHostel] = useState<number | "">("");
  const [hostels, setHostels] = useState<any[]>([]);
  const [searchMade, setSearchMade] = useState({
    isClassEmpty: false,
    isSectionEmpty: false,
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const tableRef = React.useRef<HTMLDivElement>(null);

  // Fetch class and hostel data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const classes = await fetchClasses();
        const mappedClasses =
          classes?.map((cls: any) => ({
            label: cls.name,
            value: cls.id,
            sections: cls.sections || [],
          })) || [];
        setClassOptions(mappedClasses);

        const hostels = await hostelList();
        const mappedHostels =
          hostels.result?.map((hostel: any) => ({
            label: hostel.name,
            value: hostel.id,
          })) || [];
        setHostelOptions(mappedHostels);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (!selectedClass || !selectedSection) return;
      searchHandler();
    }, 1000)
    return () => clearTimeout(delayDebounce);
  }, [search]);

  // Fetch sections for selected class
  const getSection = async (classId: any) => {
    setSelectedClass(classId);
    const sections = await fetchSections([classId]);
    const mappedSection =
      sections?.[0]?.["sections."]?.map((s: any) => ({
        label: s.name,
        value: s.id,
      })) || [];
    setSectionOptions(mappedSection);
  };

  // Handle search click
  const searchHandler = () => {

    const getHostelStudentList = async () => {
      if (!selectedClass) {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("hostel.report.toast.searchFailed")}
            subText={t("hostel.report.toast.selectClassSection")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        setSearchMade({ isClassEmpty: true, isSectionEmpty: false });
        return;
      } else if (!selectedSection) {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("hostel.report.toast.searchFailed")}
            subText={t("hostel.report.toast.selectSection")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        setSearchMade({ isClassEmpty: false, isSectionEmpty: true });
        return;
      } else {
        setSearchMade({ isClassEmpty: false, isSectionEmpty: false });
      }
      try {
        const hostelStudentList = await getHostelReport(
          selectedClass || null,
          selectedSection || null,
          selectedHostel || null,
          currentPage || null,
          pageSize || null,
          search.trim() || ""
        );

        if (hostelStudentList.data.length === 0) {
          toast.custom((toastId) => (
            <Toast
              type="info"
              message={t("hostel.report.toast.noStudents")}
              subText={t("hostel.report.toast.tryDifferent")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }

        const mappedHotelStudents = (hostelStudentList.data || []).map((student: any) => ({
          admissionNo: student.admission_no,
          classSection: student.class_section,
          costPerBed: student.cost_per_bed,
          guardianPhone: student.guardian_phone,
          hostelName: student.hostel_name,
          studentName: student.student_name,
          mobileNumber: student.mobile_number,
          roomNumber: student.room_number,
          roomType: student.room_type,
        }))
        setHostels(mappedHotelStudents);
        setTotalItems(hostelStudentList.total_count || 0);
      } catch (error) {
        console.error("Error fetching hostel student list:", error);
      }
    };

    getHostelStudentList();
  };

  const columns: Column<HostelStudent>[] = [
    { header: t("hostel.report.table.classSection"), accessor: "classSection" },
    { header: t("hostel.report.table.admissionNo"), accessor: "admissionNo" },
    { header: t("hostel.report.table.studentName"), accessor: "studentName" },
    { header: t("hostel.report.table.mobileNumber"), accessor: "mobileNumber" },
    { header: t("hostel.report.table.guardianPhone"), accessor: "guardianPhone" },
    { header: t("hostel.report.table.hostelName"), accessor: "hostelName" },
    { header: t("hostel.report.table.roomNumber"), accessor: "roomNumber" },
    { header: t("hostel.report.table.roomType"), accessor: "roomType" },
    { header: t("hostel.report.table.costPerBed"), accessor: "costPerBed" },
  ]

  const handleSearchChange = (event: any) => {
    if (!searchMade.isClassEmpty && !searchMade.isSectionEmpty) {
      setSearch(event.target.value);
    } else {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("hostel.report.toast.searchFailed")}
          subText={t("hostel.report.toast.selectClassSection")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  }
  const searchHandlerWithPage = (page: number, size: number) => {
    if (!selectedClass || !selectedSection) return;

    const getHostelStudentList = async () => {
      setLoading(true);
      try {
        const hostelStudentList = await getHostelReport(
          selectedClass || null,
          selectedSection || null,
          selectedHostel || null,
          page || 1,
          size || 10,
          search.trim() || ""
        );

        const mappedHotelStudents = (hostelStudentList.data || []).map((student: any) => ({
          admissionNo: student.admission_no,
          classSection: student.class_section,
          costPerBed: student.cost_per_bed,
          guardianPhone: student.guardian_phone,
          hostelName: student.hostel_name,
          studentName: student.student_name,
          mobileNumber: student.mobile_number,
          roomNumber: student.room_number,
          roomType: student.room_type,
        }));

        setHostels(mappedHotelStudents);
        setTotalItems(hostelStudentList.total_count || 0);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error fetching hostel student list:", error);
      } finally {
        setLoading(false);
      }
    };

    getHostelStudentList();
  };

  const buildExportFilters = (search: string): any[] => {
    const filters: any[] = [];

    if (selectedClass) {
      filters.push(["class_id", "=", Number(selectedClass)])
    }
    if (selectedSection) {
      filters.push(["section_id", "=", Number(selectedSection)])
    }
    if (selectedHostel) {
      filters.push(["hostel_id", "=", Number(selectedHostel)])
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
            <FaBed size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("hostel.report.form.title")}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          {/* Select Class */}
          <FormField label={t("hostel.report.form.selectClass")} className="flex-1" required>
            <FormInput
              type="select"
              name="selectClass"
              value={selectedClass}
              onChange={(value) => getSection(value)}
              placeholder={t("hostel.report.form.selectClass")}
              options={classOptions}
            />
            {searchMade.isClassEmpty &&
              <div className="text-red-500 text-xs mt-1">{t("hostel.report.form.classRequired")}</div>
            }
          </FormField>

          {/* Select Section */}
          <FormField label={t("hostel.report.form.selectSection")} className="flex-1" required>
            <FormInput
              type="select"
              name="selectSection"
              value={selectedSection}
              onChange={(value: any) => setSelectedSection(value)}
              placeholder={t("hostel.report.form.selectSection")}
              options={sectionOptions}
            />
            {searchMade.isSectionEmpty &&
              <div className="text-red-500 text-xs mt-1">{t("hostel.report.form.sectionRequired")}</div>
            }
          </FormField>

          {/* Select Hostel */}
          <FormField label={t("hostel.report.form.selectHostel")} className="flex-1">
            <FormInput
              type="select"
              name="selectHostel"
              value={selectedHostel}
              onChange={(value: any) => setSelectedHostel(value)}
              placeholder={t("hostel.report.form.selectHostel")}
              options={hostelOptions}
            />
          </FormField>
        </div>

        <div className="flex items-center justify-end mt-4">
          <button
            className="bg-[#4E99AD] flex justify-end text-white px-4 py-1.5 rounded hover:bg-[#4E99AD]"
            type="button"
            onClick={searchHandler}
          >
            {t("hostel.report.form.search")}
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
                <FaBed size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("hostel.report.list.title")}
                </h2>
                <p className="text-[12.5px] text-gray-400">{t("hostel.report.list.subtitle")}</p>
              </div>
            </div>

            {/* Right: Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                placeholder={t("hostel.report.list.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-full h-10 placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.hostel.reports"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "admission_no",
                  "class_section",
                  "cost_per_bed",
                  "guardian_phone",
                  "hostel_name",
                  "student_name",
                  "mobile_number",
                  "room_number",
                  "room_type",
                ]}
                fileName="Hostel Students"
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || totalItems === 0}
                customMethod="get_student_hostel_report"
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={hostels}
              loading={loading}
              loadingText={t("hostel.report.list.loading")}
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
              key={`hostel-report-table-${hostels.length}`}
            />
          </div>
        </div>
      </section>

    </>
  );
};

export default HostelReport;
