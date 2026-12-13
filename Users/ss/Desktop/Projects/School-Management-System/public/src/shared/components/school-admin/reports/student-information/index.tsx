"use client";
import React, { useState, useEffect, useCallback } from "react";
import ReportLinks from "../ReportLinks";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { listStudentCategories } from "@/lib/api/student-info/student-category";
import CommonTable from "@/components/ui/CommonTable";
import Stack from "@/components/ui/Stack";
import toast from "react-hot-toast";
import FilterAndSearch from "../FilterAndSearch";
import { getAdmissionReport, getClassSectionReport, getClassSubjectReport, getGuardianReport, getSiblingReport, getStudentClassSectionReport, getStudentGenderRatioReport, getStudentHistoryReport, getStudentProfileReport, getStudentReport, getStudentTeacherRatioReport } from "@/lib/api/report/student-information";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { Eye, EyeOff } from "lucide-react";
import CustomPopup from "@/components/ui/CustomPopup";
import { useTranslation } from "react-i18next";

const StudentInfo = () => {
  const { t } = useTranslation();
  const [reportData, setReportData] = useState<any[]>([]);
  const [modalData, setModalData] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<string>("");
  const [showListing, setShowListing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPopupItems, setTotalPopupItems] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchText, setSearchText] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClassData, setSelectedClassData] = useState<any>(null);
  const tableRef = React.useRef<HTMLDivElement>(null);
  const popUpTableRef = React.useRef<HTMLDivElement>(null);
  const [exportFilters, setExportFilters] = useState<{
    selectClass: number | null;
    selectSection: number | null;
    selectGender: string | null;
    selectRTE: string | null;
    selectCategory: number | null;
    searchText: string | null;
    selectAdmissionYear: number | null;
    fromDate: string | null;
    toDate: string | null;
    selectType: string | null;
    admissionDate: string | null;
  }>({
    selectClass: null,
    selectSection: null,
    selectGender: null,
    selectRTE: null,
    selectCategory: null,
    searchText: "",
    selectAdmissionYear: null,
    fromDate: null,
    toDate: null,
    selectType: null,
    admissionDate: null,
  });

  const [classOptions, setClassOptions] = useState<
    { label: string; value: number; sections: number[] }[]
  >([]);
  const [sectionOptions, setSectionOptions] = useState<
    { label: string; value: number }[]
  >([]);
  const [categoryOptions, setCategoryOptions] = useState<
  { label: string, value: number }[]
  >([])
  const [filters, setFilters] = useState({
    classId: null,
    sectionId: null,
    categoryId: null,
    gender: null,
    rte: null,
    keyword: "",
  });
  const reportContent = [
    { title: t("reports.studentInformation.reportTitles.studentReport"), action: studentReport },
    { title: t("reports.studentInformation.reportTitles.classSectionReport"), action: classSectionReport},
    { title: t("reports.studentInformation.reportTitles.guardianReport"), action: guardianReport },
    { title: t("reports.studentInformation.reportTitles.studentHistory"), action: studentHistory },
    { title: t("reports.studentInformation.reportTitles.classSubjectReport"), action: classSubjectReport },
    { title: t("reports.studentInformation.reportTitles.admissionReport"), action: admissionReport },
    { title: t("reports.studentInformation.reportTitles.siblingReport"), action: siblingReport },
    { title: t("reports.studentInformation.reportTitles.studentProfile"), action: studentProfile },
    { title: t("reports.studentInformation.reportTitles.studentGenderRatioReport"), action: studentGenderRatioReport },
    { title: t("reports.studentInformation.reportTitles.studentTeacherRatioReport"), action: studentTeacherRatioReport },
  ];

  useEffect(()=>{
     setReportData([])
     setFilters({
       classId: null,
       sectionId: null,
       categoryId: null,
       gender: null,
       rte: null,
       keyword: "",
   });
   }, [selectedReport])

  useEffect(() => {
    if (!selectedReport) return;

    const delayDebounce = setTimeout( async() => {
      // Put API call here
      if (selectedReport === "Guardian Report") {
        fetchGuardianReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Student Report") {
        fetchStudentReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Class & Section Report") {
        if (isModalOpen === false) {
          fetchClassSectionReport({ ...filters, searchText }, currentPage, pageSize)
        } else {
          const res = await getStudentClassSectionReport(
            selectedClassData?.class_id,
            selectedClassData?.section_id,
            searchText,
            (currentPage - 1) * pageSize,
            pageSize
          );
          if (!res || res.length === 0) {
            toast.custom((tItem) => (
              <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")}/>
            ));
            setModalData([]);
            // setTotalItems(0);
            return;
          }

          const mappedStudents = (res || []).map((student: any) => ({
            admissionNo: student?.admission_no || "-",
            name: `${student?.first_name ?? ""} ${student?.last_name ?? ""}`.trim() || "-",
            class: `${student?.["class_."]?.name ?? "-"} ${student?.["section."]?.name ?? "-"}`,
            fatherName: student?.["parents."]?.[0]?.father_name || "-",
            dob: student?.date_of_birth
              ? `${student.date_of_birth.day}-${student.date_of_birth.month}-${student.date_of_birth.year}`
              : "-",
            gender: student?.gender || "-",
            category: student?.["category."]?.name || "-",
            mobileNo: student?.mobile_number || "-",
          }));
          // mapped students ready

          setModalData(mappedStudents);

          setTotalPopupItems(mappedStudents.length)
        }
      } else if (selectedReport === "Student History") {
        fetchStudentHistoryReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Class Subject Report") {
        fetchClassSubjectReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Sibling Report") {
        fetchSiblingReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Student Profile") {
        fetchStudentProfile({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Admission Report") {
        fetchAdmissionReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Student Gender Ratio Report") {
        setCurrentPage(1)
        fetchStudentGenderReport({ ...filters, searchText }, currentPage, pageSize);
      } else if (selectedReport === "Student Teacher Ratio Report") {
        setCurrentPage(1)
        fetchStudentTeacherReport({ ...filters, searchText }, currentPage, pageSize);
      }
    }, 1000);

    return () => clearTimeout(delayDebounce);
  }, [searchText]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);

    if (selectedReport === "Student Report") {
      fetchStudentReport(filters, page, pageSize);
    } else if (selectedReport === "Guardian Report") {
      fetchGuardianReport(filters, page, pageSize);
    } else if (selectedReport === "Student History") {
      fetchStudentHistoryReport(filters, page, pageSize);
    } else if (selectedReport === "Class Subject Report") {
      fetchClassSubjectReport(filters, page, pageSize);
    } else if (selectedReport === "Sibling Report") {
      fetchSiblingReport(filters, page, pageSize);
    } else if (selectedReport === "Student Profile") {
      fetchStudentProfile(filters, page, pageSize);
    } else if (selectedReport === "Admission Report") {
      fetchAdmissionReport(filters, page, pageSize);
    } else if (selectedReport === "Class & Section Report") {
      fetchClassSectionReport(filters, page, pageSize);
    } else if (selectedReport === "Student Gender Ratio Report") {
      fetchStudentGenderReport(filters, page, pageSize);
    } else if (selectedReport === "Student Teacher Ratio Report") {
      fetchStudentTeacherReport(filters, page, pageSize);
    }
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);

    if (selectedReport === "Student Report") {
      fetchStudentReport(filters, 1, size);
    } else if (selectedReport === "Guardian Report") {
      fetchGuardianReport(filters, 1, size);
    } else if (selectedReport === "Student History") {
      fetchStudentHistoryReport(filters, 1, size);
    } else if (selectedReport === "Class Subject Report") {
      fetchClassSubjectReport(filters, 1, size);
    } else if (selectedReport === "Sibling Report") {
      fetchSiblingReport(filters, 1, size);
    } else if (selectedReport === "Student Profile") {
      fetchStudentProfile(filters, 1, size);
    } else if (selectedReport === "Admission Report") {
      fetchAdmissionReport(filters, 1, size);
    }

    setCurrentPage(1); // Reset to first page on size change
  };

  // --- Fetch Classes ---
  async function studentReport() {
    setShowListing(true);
    setSelectedReport("Student Report");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);

      // Fetch Student Categories
      const categories = await listStudentCategories();
      if (categories) {
        const mappedCategory = categories?.result?.map((ctg: any) => ({
          label: ctg.name,
          value: ctg.id
        }))
        setCategoryOptions(mappedCategory)
      }
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }

  const handleFilterChange = useCallback((newFilters: Record<string, any>) => {
    // filters updated from child

    // Defer updates so we don't call setState during child render (avoids
    // "Cannot update a component while rendering a different component")
    setTimeout(() => {
      setExportFilters(prev => ({
        ...prev,
        ...newFilters,
        searchText: searchText || "",
      }));

      setFilters(newFilters as typeof filters);
    }, 0);
  }, [searchText]);

  const handleSearch = () => {
    // run search with filters
    if (selectedReport === "Student Report") {
      fetchStudentReport(filters);
    } else if (selectedReport === "Guardian Report") {
      fetchGuardianReport(filters);
    } else if (selectedReport === "Student History") {
      fetchStudentHistoryReport(filters);
    } else if (selectedReport === "Class Subject Report") {
      fetchClassSubjectReport(filters)
    } else if (selectedReport === "Sibling Report") {
      fetchSiblingReport(filters)
    } else if (selectedReport === "Student Profile") {
      fetchStudentProfile(filters)
    } else if (selectedReport === "Admission Report") {
      fetchAdmissionReport(filters)
    }
  };

  const fetchAdmissionReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getAdmissionReport(
        newFilter?.selectType ?? null,
        newFilter?.fromDate ?? null,
        newFilter?.toDate ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received


      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        admissionNo: student?.admission_no || "-",
        studentName: student?.student_name || "-",
        class: student?.class || "-",
        fatherName: student?.father_name || "-",
        dob: student?.date_of_birth || "-",
        admissionDate: student?.admission_date || "-",
        gender: student?.gender || "-",
        category: student?.category || "-",
        mobileNo: student?.mobile_number || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const fetchStudentProfile = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getStudentProfileReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectSection ?? null,
        newFilter?.admissionDate ?? null,
        newFilter?.fromDate ?? null,
        newFilter?.toDate ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received


      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        admissionNo: student?.admission_no || "-",
        rollNo: student?.roll_number || "-",
        class: student?.class || "-",
        section: student?.section || "-",
        firstName: student?.first_name || "-",
        gender: student?.gender || "-",
        dob: student?.date_of_birth || "-",
        category: student?.category || "-",
        religion: student?.religion || "-",
        caste: student?.caste || "-",
        mobileNo: student?.mobile_number || "-",
        email: student?.email || "-",
        admissionDate: student?.admission_date || "-",
        bloodGroup: student?.blood_group || "-",
        house: student?.house || "-",
        height: student?.height || "-",
        weight: student?.weight || "-",
        measurementDate: student?.measurement_date || "-",
        feesDiscount: student?.fees_discount || "-",

        // Family Details
        fatherName: student?.father_name || "-",
        fatherPhone: student?.father_phone || "-",
        fatherOccupation: student?.father_occupation || "-",

        motherName: student?.mother_name || "-",
        motherPhone: student?.mother_phone || "-",
        motherOccupation: student?.mother_occupation || "-",

        ifGuardianIs: student?.if_guardian_is || "-",
        guardianName: student?.guardian_name || "-",
        guardianRelation: student?.guardian_relation || "-",
        guardianPhone: student?.guardian_phone || "-",
        guardianOccupation: student?.guardian_occupation || "-",
        guardianEmail: student?.guardian_email || "-",
        guardianAddress: student?.guardian_address || "-",

        currentAddress: student?.current_address || "-",
        permanentAddress: student?.permanent_address || "-",

        routeList: student?.route_list || "-",
        hostelDetails: student?.hostel_details || "-",
        roomNo: student?.room_no || "-",

        bankAccountNo: student?.bank_account_number || "-",
        bankName: student?.bank_name || "-",
        ifscCode: student?.ifsc_code || "-",

        nationalIdentificationNo: student?.national_identification_number || "-",
        localIdentificationNo: student?.local_identification_number || "-",
        rte: student?.rte || "-",
        previousSchoolDetails: student?.previous_school_details || "-",
        note: student?.note || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const fetchSiblingReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getSiblingReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectSection ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received


      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        fatherName: student?.father_name || "-",
        motherName: student?.mother_name || "-",
        guardianName: student?.guardian_name || "-",
        guardianPhone: student?.guardian_phone || "-",
        studentNameSibling: student?.student_name_sibling || "-",
        class: student?.class || "-",
        admissionDate: student?.admission_date || "-",
        gender: student?.gender || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const fetchClassSubjectReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getClassSubjectReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectSection ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received


      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        class: student?.class || "-",
        section: student?.section || "-",
        subject: student?.subject || "-",
        teacher: student?.teacher || "-",
        time: student?.time || "-",
        roomNo: student?.room_no || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const fetchStudentHistoryReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getStudentHistoryReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectAdmissionYear ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received

      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        admissionNo: student?.admission_no || "-",
        studentName: student?.student_name || "-",
        admissionDate: student?.admission_date || "-",
        classSE: student?.class_start_end || "-",
        sessionSE: student?.session_start_end || "-",
        years: student?.years || "-",
        mobileNo: student?.mobile_number || "-",
        guardianName: student?.guardian_name || "-",
        guardianPhone: student?.guardian_phone || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const handleViewButton = async (student: any, page = 1, size = 10) => {
     const offset = (page - 1) * size;
 
     try {
      const res = await getStudentClassSectionReport(
        student?.class_id ?? null,
        student?.section_id ?? null,
        searchText,
        offset,
        size
      );
      // response received

      if (!res || res.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")}/>
        ));
        setModalData([]);
        // setTotalItems(0);
        return;
      }

      const mappedStudents = (res || []).map((student: any) => ({
        admissionNo: student?.admission_no || "-",
        name: `${student?.first_name ?? ""} ${student?.last_name ?? ""}`.trim() || "-",
        class: `${student?.["class_."]?.name ?? "-"} ${student?.["section."]?.name ?? "-"}`,
        fatherName: student?.["parents."]?.[0]?.father_name || "-",
        dob: student?.date_of_birth
          ? `${student.date_of_birth.day}-${student.date_of_birth.month}-${student.date_of_birth.year}`
          : "-",
        gender: student?.gender || "-",
        category: student?.["category."]?.name || "-",
        mobileNo: student?.mobile_number || "-",
      }));
      // mapped students ready

      setModalData(mappedStudents);

      setTotalPopupItems(mappedStudents.length)

      setSelectedClassData(student);
      setIsModalOpen(true);
    } catch (err) {
      console.error("Error in handleViewButton:", err);
    }
  };

  const fetchClassSectionReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getClassSectionReport(
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received

      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noClassFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        name: student?.s_no || "-",
        className: student?.class_name || "-",
        studentsCount: student?.students_count || "-",
        action: (
          <button
            onClick={() => handleViewButton(student)}
            className="p-2 text-[#4E99AD] hover:text-[#4E99AD]"
            title={t("reports.studentInformation.messages.viewDetails")}
          >
            <Eye size={18} />
          </button>
        )
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  // Wrapper: keeps same call-sites working, but forwards page & size
  // function studentGenderRatioReport(newFilter?: Record<string, any>, page = currentPage, size = pageSize) {
  //   setShowListing(true);
  //   setSelectedReport("Student Gender Ratio Report");
  //   const filterToUse = newFilter ?? filters;
  //   fetchStudentGenderReport(filterToUse, page, size);
  // }

  // function studentTeacherRatioReport(newFilter?: Record<string, any>, page = currentPage, size = pageSize) {
  //   setShowListing(true);
  //   setSelectedReport("Student Teacher Ratio Report");
  //   const filterToUse = newFilter ?? filters;
  //   fetchStudentTeacherReport(filterToUse, page, size);
  // }

  const fetchStudentGenderReport = async (newFilter: Record<string, any>, page = 1, size = 10) => {
     setLoading(true);
     try {
       const offset = (page - 1) * size;
       const res = await getStudentGenderRatioReport(newFilter?.searchText ?? null, offset, size);
       // response received

      const payload = res?.result ?? res;
      const dataArray = Array.isArray(payload?.data) ? payload.data : [];
      const total = Number(payload?.total_count ?? payload?.totalCount ?? dataArray.length ?? 0);

      if (!dataArray || dataArray.length === 0) {
        toast.custom((tItem) => <Toast type="info" message={t("reports.studentInformation.messages.noRecordFound")} />);
        setReportData([]);
        setTotalItems(0);
        setCurrentPage(page);
        setPageSize(size);
        return;
      }

      const mappedStudents = dataArray.map((student: any) => ({
        classSection: student?.class_section || "-",
        totalBoys: student?.total_boys ?? "-",
        totalGirls: student?.total_girls ?? "-",
        totalStudents: student?.total_students ?? "-",
        boysGirlsRatio: student?.boys_girls_ratio || "-",
        class_id: student?.class_id,
        section_id: student?.section_id,
      }));

      setReportData(mappedStudents);
      setTotalItems(Number.isFinite(total) ? total : mappedStudents.length);
      setCurrentPage(page);
      setPageSize(size);
    } catch (error) {
      console.error("Error fetching Student Gender Ratio:", error);
    } finally {
      setLoading(false);
    }
  }

  const fetchStudentTeacherReport = async (newFilter: Record<string, any>, page = 1, size = 10) => {
     setLoading(true);
     try {
       const offset = (page - 1) * size;
       const res = await getStudentTeacherRatioReport(newFilter?.searchText ?? null, offset, size);
       // response received

      const payload = res?.result ?? res;
      const dataArray = Array.isArray(payload?.data) ? payload.data : [];
      const total = Number(payload?.total_count ?? payload?.totalCount ?? dataArray.length ?? 0);

      if (!dataArray || dataArray.length === 0) {
        toast.custom((tItem) => <Toast type="info" message={t("reports.studentInformation.messages.noRecordFound")} />);
        setReportData([]);
        setTotalItems(0);
        setCurrentPage(page);
        setPageSize(size);
        return;
      }

      const mappedStudents = dataArray.map((student: any) => ({
        classSection: student?.class_section || "-",
        totalStudents: student?.total_students ?? "-",
        totalAssignedTeachers: student?.total_assigned_teachers ?? "-",
        studentTeacherRatio: student?.student_teacher_ratio || "-",
        class_id: student?.class_id,
        section_id: student?.section_id,
      }));

      setReportData(mappedStudents);
      setTotalItems(Number.isFinite(total) ? total : mappedStudents.length);
      setCurrentPage(page);
      setPageSize(size);
    } catch (error) {
      console.error("Error fetching Student Teacher Ratio:", error);
    } finally {
      setLoading(false);
    }
  }

  const fetchGuardianReport = async (newFilter: Record<string, any>, page = 1, size = 10) =>{
     setLoading(true)

    try {
      const offset = (page - 1) * size;
      const res = await getGuardianReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectSection ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );
      // response received


      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        classSection: student?.class_section || "-",
        admissionNo: student?.admission_no || "-",
        studentName: student?.student_name || "-",
        mobileNo: student?.mobile_number || "-",
        guardianName: student?.guardian_name || "-",
        guardianRelation: student?.guardian_relation || "-",
        guardianPhone: student?.guardian_phone || "-",
        fatherName: student?.father_name || "-",
        fatherPhone: student?.father_phone || "-",
        motherName: student?.mother_name || "-",
        motherPhone: student?.mother_phone || "-"
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Guardian Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false)
    }
  }

  const fetchStudentReport = async (newFilter: Record<string, any>, page = 1, size = 10) => {
     setLoading(true);

    try {
      const offset = (page - 1) * size;
      const res = await getStudentReport(
        newFilter?.selectClass ?? null,
        newFilter?.selectSection ?? null,
        newFilter?.selectCategory ?? null,
        newFilter?.selectGender ?? null,
        newFilter?.selectRTE ?? null,
        newFilter?.searchText ?? null,
        offset,
        size
      );

      if (!res?.data || res.data.length === 0) {
        toast.custom((tItem) => (
          <Toast type="info" message={t("reports.studentInformation.messages.noStudentFound")} subText={t("reports.studentInformation.messages.tryDifferentFilters")} />
        ));
        setReportData([]);
        setTotalItems(0);
        return;
      }

      const mappedStudents = (res.data || []).map((student: any) => ({
        section_name: student.section || "-",
        admissionNp: student.admission_no || "-",
        name: student.student_name || "-",
        fatherName: student.father_name || "-",
        dob: student.date_of_birth || "-",
        gender: student.gender || "-",
        category: student.category || "-",
        mobileNo: student.mobile_number || "-",
        localIdentificationNo: student.local_identification_number || "-",
        nationalIdentificationNo: student.national_identification_number || "-",
        rte: student.rte || "-",
      }));

      setReportData(mappedStudents);
      setTotalItems(res.total_count || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Error fetching Student Report!", error);
      toast.custom((tItem) => (
        <Toast type="error" message={t("reports.studentInformation.messages.errorFetchingReport")} subText={t("reports.studentInformation.messages.pleaseTryAgain")} />
      ));
    } finally {
      setLoading(false);
    }
  };



  // --- Handle Class Change ---
  const handleClassChange = async (classId: number) => {
  const selectedClass = classOptions.find((cls) => cls.value === classId);
  
  if (!selectedClass) return;
 
  try {
    const sections = await fetchSections([selectedClass.value]);
    const sectionArray = sections[0]?.["sections."] || [];
    const mappedSections = sectionArray.map((s: any) => ({
      label: s.name,
      value: s.id,
    }));
    setSectionOptions(mappedSections);
   } catch (err) {
     console.error("Error fetching sections:", err);
   }
};

  async function guardianReport() { 
    setShowListing(true);
    setSelectedReport("Guardian Report");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }
  function classSectionReport() { 
    setShowListing(true);
    setSelectedReport("Class & Section Report");
    fetchClassSectionReport(filters)
  }
  async function studentHistory() {
    setShowListing(true);
    setSelectedReport("Student History");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }
  async function classSubjectReport() {
    setShowListing(true);
    setSelectedReport("Class Subject Report");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }
  function admissionReport() {
    setShowListing(true);
    setSelectedReport("Admission Report");
  }
  async function siblingReport() {
    setShowListing(true);
    setSelectedReport("Sibling Report");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }
  async function studentProfile() {
    setShowListing(true);
    setSelectedReport("Student Profile");
    try {
      const classes = await fetchClasses();
      const mappedClasses =
        classes?.map((cls: any) => ({
          label: cls.name,
          value: cls.id,
          sections: cls.sections || [],
        })) || [];
      setClassOptions(mappedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
    }
  }
  function studentGenderRatioReport() {
    setShowListing(true);
    setSelectedReport("Student Gender Ratio Report");
    fetchStudentGenderReport(filters)
  }
  async function studentTeacherRatioReport(page = 1, size = 10) {
    setShowListing(true);
    setSelectedReport("Student Teacher Ratio Report");
    fetchStudentTeacherReport(filters)
  }

  const modalColumns = {
    classSectionReport: [
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNo"},
      { header: t("reports.studentInformation.tableHeaders.studentName"), accessor: "name" },
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "class" },
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.dateOfBirth"), accessor: "dob"},
      { header: t("reports.studentInformation.tableHeaders.gender"), accessor: "gender"},
      { header: t("reports.studentInformation.tableHeaders.category"), accessor: "category"},
      { header: t("reports.studentInformation.tableHeaders.mobileNo"), accessor: "mobileNo"},
    ],
  }

  const popUpColumns =
  selectedReport === "Class & Section Report"
    ? modalColumns.classSectionReport
    : []

  // Columns definition for CommonTable
  const reportColumns = {
    studentReport: [
      { header: t("reports.studentInformation.tableHeaders.section"), accessor: "section_name" },
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNp"},
      { header: t("reports.studentInformation.tableHeaders.studentName"), accessor: "name" },
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.dateOfBirth"), accessor: "dob"},
      { header: t("reports.studentInformation.tableHeaders.gender"), accessor: "gender"},
      { header: t("reports.studentInformation.tableHeaders.category"), accessor: "category"},
      { header: t("reports.studentInformation.tableHeaders.mobileNo"), accessor: "mobileNo"},
      { header: t("reports.studentInformation.tableHeaders.localIdentificationNo"), accessor: "localIdentificationNo"},
      { header: t("reports.studentInformation.tableHeaders.nationalIdentificationNo"), accessor: "nationalIdentificationNo" },
      { header: t("reports.studentInformation.tableHeaders.rte"), accessor: "rte" }
    ],
    classSectionReport: [
      { header: t("reports.studentInformation.tableHeaders.sNo"), accessor: "name" },
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "className" },
      { header: t("reports.studentInformation.tableHeaders.student"), accessor: "studentsCount" },
      { header: t("reports.studentInformation.tableHeaders.action"), accessor: "action", action: ()=> {}}
    ],
    guardianReport: [
      { header: t("reports.studentInformation.tableHeaders.classSection"), accessor: "classSection"},
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNo"},
      { header: t("reports.studentInformation.tableHeaders.studentName"), accessor: "studentName"},
      { header: t("reports.studentInformation.tableHeaders.mobileNo"), accessor: "mobileNo"},
      { header: t("reports.studentInformation.tableHeaders.guardianName"), accessor: "guardianName"},
      { header: t("reports.studentInformation.tableHeaders.guardianRelation"), accessor: "guardianRelation"},
      { header: t("reports.studentInformation.tableHeaders.guardianPhone"), accessor: "guardianPhone"},
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.fatherPhone"), accessor: "fatherPhone"},
      { header: t("reports.studentInformation.tableHeaders.motherName"), accessor: "motherName"},
      { header: t("reports.studentInformation.tableHeaders.motherPhone"), accessor: "motherPhone"},
    ],
    studentHistory: [
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNo"},
      { header: t("reports.studentInformation.tableHeaders.studentName"), accessor: "studentName"},
      { header: t("reports.studentInformation.tableHeaders.admissionDate"), accessor: "admissionDate"},
      { header: t("reports.studentInformation.tableHeaders.classStartEnd"), accessor: "classSE"},
      { header: t("reports.studentInformation.tableHeaders.sessionStartEnd"), accessor: "sessionSE"},
      { header: t("reports.studentInformation.tableHeaders.years"), accessor: "years"},
      { header: t("reports.studentInformation.tableHeaders.mobileNumber"), accessor: "mobileNo"},
      { header: t("reports.studentInformation.tableHeaders.guardianName"), accessor: "guardianName"},
      { header: t("reports.studentInformation.tableHeaders.guardianPhone"), accessor: "guardianPhone"},
    ],
    classSubjectReport: [
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "class"},
      { header: t("reports.studentInformation.tableHeaders.section"), accessor: "section"},
      { header: t("reports.studentInformation.tableHeaders.subject"), accessor: "subject"},
      { header: t("reports.studentInformation.tableHeaders.teacher"), accessor: "teacher"},
      { header: t("reports.studentInformation.tableHeaders.time"), accessor: "time"},
      { header: t("reports.studentInformation.tableHeaders.roomNo"), accessor: "roomNo"},
    ],
    admissionReport: [
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNo"},
      { header: t("reports.studentInformation.tableHeaders.studentName"), accessor: "studentName"},
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "class"},
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.dateOfBirth"), accessor: "dob"},
      { header: t("reports.studentInformation.tableHeaders.admissionDate"), accessor: "admissionDate"},
      { header: t("reports.studentInformation.tableHeaders.gender"), accessor: "gender"},
      { header: t("reports.studentInformation.tableHeaders.category"), accessor: "category"},
      { header: t("reports.studentInformation.tableHeaders.mobileNumber"), accessor: "mobileNo"},
    ],
    siblingReport: [
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.motherName"), accessor: "motherName"},
      { header: t("reports.studentInformation.tableHeaders.guardianName"), accessor: "guardianName"},
      { header: t("reports.studentInformation.tableHeaders.guardianPhone"), accessor: "guardianPhone"},
      { header: t("reports.studentInformation.tableHeaders.studentNameSibling"), accessor: "studentNameSibling"},
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "class"},
      { header: t("reports.studentInformation.tableHeaders.admissionDate"), accessor: "admissionDate"},
      { header: t("reports.studentInformation.tableHeaders.gender"), accessor: "gender"},
    ],
    studentProfile: [
      { header: t("reports.studentInformation.tableHeaders.admissionNo"), accessor: "admissionNo" },
      { header: t("reports.studentInformation.tableHeaders.rollNo"), accessor: "rollNo"},
      { header: t("reports.studentInformation.tableHeaders.class"), accessor: "class"},
      { header: t("reports.studentInformation.tableHeaders.section"), accessor: "section"},
      { header: t("reports.studentInformation.tableHeaders.firstName"), accessor: "firstName"},
      { header: t("reports.studentInformation.tableHeaders.gender"), accessor: "gender"},
      { header: t("reports.studentInformation.tableHeaders.dateOfBirth"), accessor: "dob"},
      { header: t("reports.studentInformation.tableHeaders.category"), accessor: "category"},
      { header: t("reports.studentInformation.tableHeaders.religion"), accessor: "religion"},
      { header: t("reports.studentInformation.tableHeaders.caste"), accessor: "caste"},
      { header: t("reports.studentInformation.tableHeaders.mobileNo"), accessor: "mobileNo" },
      { header: t("reports.studentInformation.tableHeaders.email"), accessor: "email"},
      { header: t("reports.studentInformation.tableHeaders.admissionDate"), accessor: "admissionDate"},
      { header: t("reports.studentInformation.tableHeaders.bloodGroup"), accessor: "bloodGroup"},
      { header: t("reports.studentInformation.tableHeaders.house"), accessor: "house"},
      { header: t("reports.studentInformation.tableHeaders.height"), accessor: "height"},
      { header: t("reports.studentInformation.tableHeaders.weight"), accessor: "weight"},
      { header: t("reports.studentInformation.tableHeaders.measurementDate"), accessor: "measurementDate"},
      { header: t("reports.studentInformation.tableHeaders.feesDiscount"), accessor: "feesDiscount"},
      { header: t("reports.studentInformation.tableHeaders.fatherName"), accessor: "fatherName"},
      { header: t("reports.studentInformation.tableHeaders.fatherPhone"), accessor: "fatherPhone"},
      { header: t("reports.studentInformation.tableHeaders.fatherOccupation"), accessor: "fatherOccupation" },
      { header: t("reports.studentInformation.tableHeaders.motherName"), accessor: "motherName"},
      { header: t("reports.studentInformation.tableHeaders.motherPhone"), accessor: "motherPhone"},
      { header: t("reports.studentInformation.tableHeaders.motherOccupation"), accessor: "motherOccupation" },
      { header: t("reports.studentInformation.tableHeaders.ifGuardianIs"), accessor: "ifGuardianIs"},
      { header: t("reports.studentInformation.tableHeaders.guardianName"), accessor: "guardianName"},
      { header: t("reports.studentInformation.tableHeaders.guardianRelation"), accessor: "guardianRelation"},
      { header: t("reports.studentInformation.tableHeaders.guardianPhone"), accessor: "guardianPhone"},
      { header: t("reports.studentInformation.tableHeaders.guardianOccupation"), accessor: "guardianOccupation" },
      { header: t("reports.studentInformation.tableHeaders.guardianEmail"), accessor: "guardianEmail"},
      { header: t("reports.studentInformation.tableHeaders.guardianAddress"), accessor: "guardianAddress"},
      { header: t("reports.studentInformation.tableHeaders.currentAddress"), accessor: "currentAddress"},
      { header: t("reports.studentInformation.tableHeaders.permanentAddress"), accessor: "permanentAddress"},
      { header: t("reports.studentInformation.tableHeaders.routeList"), accessor: "routeList"},
      { header: t("reports.studentInformation.tableHeaders.hostelDetails"), accessor: "hostelDetails"},
      { header: t("reports.studentInformation.tableHeaders.roomNo"), accessor: "roomNo" },
      { header: t("reports.studentInformation.tableHeaders.bankAccountNo"), accessor: "bankAccountNo"},
      { header: t("reports.studentInformation.tableHeaders.bankName"), accessor: "bankName"},
      { header: t("reports.studentInformation.tableHeaders.ifscCode"), accessor: "ifscCode"},
      { header: t("reports.studentInformation.tableHeaders.nationalIdentificationNo"), accessor: "nationalIdentificationNo"},
      { header: t("reports.studentInformation.tableHeaders.localIdentificationNo"), accessor: "localIdentificationNo"},
      { header: t("reports.studentInformation.tableHeaders.rte"), accessor: "rte"},
      { header: t("reports.studentInformation.tableHeaders.previousSchoolDetails"), accessor: "previousSchoolDetails"},
      { header: t("reports.studentInformation.tableHeaders.note"), accessor: "note"},
    ],
    studentGenderRatioReport: [
      { header: t("reports.studentInformation.tableHeaders.classSection"), accessor: "classSection"},
      { header: t("reports.studentInformation.tableHeaders.totalBoys"), accessor: "totalBoys"},
      { header: t("reports.studentInformation.tableHeaders.totalGirls"), accessor: "totalGirls"},
      { header: t("reports.studentInformation.tableHeaders.totalStudents"), accessor: "totalStudents"},
      { header: t("reports.studentInformation.tableHeaders.boysGirlsRatio"), accessor: "boysGirlsRatio"},
    ],
    studentTeacherRatioReport: [
      { header: t("reports.studentInformation.tableHeaders.classSection"), accessor: "classSection"},
      { header: t("reports.studentInformation.tableHeaders.totalStudents"), accessor: "totalStudents"},
      { header: t("reports.studentInformation.tableHeaders.totalAssignedTeachers"), accessor: "totalAssignedTeachers"},
      { header: t("reports.studentInformation.tableHeaders.studentTeacherRatio"), accessor: "studentTeacherRatio"},
    ]
  }
  const columns =
  selectedReport === "Student Report"
    ? reportColumns.studentReport
    : selectedReport === "Class & Section Report"
    ? reportColumns.classSectionReport
    : selectedReport === "Guardian Report"
    ? reportColumns.guardianReport
    : selectedReport === "Student History"
    ? reportColumns.studentHistory
    : selectedReport === "Class Subject Report"
    ? reportColumns.classSubjectReport
    : selectedReport === "Admission Report"
    ? reportColumns.admissionReport
    : selectedReport === "Sibling Report"
    ? reportColumns.siblingReport
    : selectedReport === "Student Profile"
    ? reportColumns.studentProfile
    : selectedReport === "Student Gender Ratio Report"
    ? reportColumns.studentGenderRatioReport
    : selectedReport === "Student Teacher Ratio Report"
    ? reportColumns.studentTeacherRatioReport
    : []

  const fetchData = useCallback(() => {
    studentReport();
  }, []);

  const getTenantId = (): number => {
    const tenantId = Number(localStorage.getItem('tenantIDs')) ?? null;
    return tenantId;
  }

  const getUserId = (): number => {
    return Number(localStorage.getItem('userId')) ?? null;
  }
 
  const exportReportContent = [
  {
    report: "Student Report",
    model: "school.student.reports",
    customMethod: "get_student_report",
    filters: [["class_id","=",exportFilters?.selectClass],["section_id","=",exportFilters?.selectSection],["gender","=", exportFilters?.selectGender],["rte","=", exportFilters?.selectRTE],["category_id","=", exportFilters?.selectCategory]],
    filename: "Class_Report",
  },
  {
    report: "Class & Section Report",
    model: "school.student.reports",
    customMethod: "get_class_section_report",
    filters: [["search_text","=",exportFilters?.searchText]],
    filename: "Class_Section_Report",
  },
  {
    report: "Guardian Report",
    model: "school.student.reports",
    customMethod: "get_guardian_report",
    filters: [["class_id","=", exportFilters?.selectClass],["section_id","=", exportFilters?.selectSection],["search_text","=", exportFilters?.searchText]],
    filename: "Guardian_Report",
  },
  {
    report: "Student History",
    model: "school.student.reports",
    customMethod: "get_guardian_report", 
    filters: [["admission_year","=", exportFilters?.selectAdmissionYear],["class_id","=", exportFilters?.selectClass],["search_text","=", exportFilters?.searchText]],
    filename: "Student_History_Report",
  },
  {
    report: "Class Subject Report",
    model: "school.student.reports",
    customMethod: "get_class_subject_report", 
    filters: [["section_id","=", exportFilters?.selectSection],["class_id","=", exportFilters?.selectClass],["search_text","=", exportFilters?.searchText]],
    filename: "Class_Subject_Report",
  },
  {
    report: "Admission Report",
    model: "school.student.reports",
    customMethod: "get_admission_report", 
    filters: [["admission_date_filter","=", exportFilters?.selectType],["from_date","=", exportFilters?.fromDate],["to_date","=", exportFilters?.toDate],["search_text","=", exportFilters?.searchText]],
    filename: "Admission_Report",
  },
  {
    report: "Sibling Report",
    model: "school.student.reports",
    customMethod: "get_sibling_report", 
    filters: [["class_id","=", exportFilters?.selectClass],["section_id","=", exportFilters?.selectSection],["search_text","=", exportFilters?.searchText]],
    filename: "Sibling_report",
  },
  {
    report: "Student Profile",
    model: "school.student.reports",
    customMethod: "get_student_profile_report", 
    filters: [["class_id","=", exportFilters?.selectClass],["section_id","=", exportFilters?.selectSection],["admission_date_filter","=", exportFilters?.admissionDate]
  ,["from_date","=", exportFilters?.fromDate],["to_date","=", exportFilters?.fromDate],["search_text","=", exportFilters?.searchText]],
    filename: "Student_Profile_report",
  },
  {
    report: "Student Gender Ratio Report",
    model: "school.student.reports",
    customMethod: "get_student_gender_ratio_report", 
    filters: [["search_text","=", exportFilters?.searchText]],
    filename: "Student_Gender_Ratio_report",
  },
  {
    report: "Student Teacher Ratio Report",
    model: "school.student.reports",
    customMethod: "get_student_teacher_ratio_report", 
    filters: [["search_text","=", exportFilters?.searchText]],
    filename: "Student_Gender_Ratio_report",
  },
];



  const selectedExportConfig = exportReportContent.find(
    (item) => item.report === selectedReport
  );

  const popUpExportReportContent = [
    {
      report: "Class & Section Report",
      model: "school.student.reports",
      customMethod: "get_class_section_report",
      filters: [["search_text","=",exportFilters?.searchText]],
      filename: "Class_Section_Report",
    },
  ];

  const selectedPopUpExportConfig = popUpExportReportContent.find(
    (item) => item.report === selectedReport
  );
  
  return (
    <Stack gap={6} className="mx-4 my-3">
      <ReportLinks reportContent={reportContent} />

      {/* --- Filters Section --- */}
      {selectedReport && selectedReport != "Student Gender Ratio Report" && selectedReport != "Student Teacher Ratio Report" && selectedReport != "Class & Section Report" &&(
        <FilterAndSearch
          key={selectedReport}
          report={selectedReport}
          classOptions={classOptions}
          sectionOptions={sectionOptions}
          categoryOptions= {categoryOptions}
          onClassChange={handleClassChange}
          onSectionChange={() => {}}
          onFilterChange={handleFilterChange}
          onSearch={handleSearch}
        />
      )}

      {showListing && (
        <>
          {(
            <div ref={tableRef}>
              <CommonTable
                title={t("reports.studentInformation.ui.studentReport")}
                titleRight={
                  <FormField>
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        placeholder={t("reports.studentInformation.ui.searchPlaceholder")}
                        value={searchText}
                        onChange={(e) => {
                          const newSearchText = e.target.value;
                          setSearchText(newSearchText);
                          
                          // Update exportFilters.searchText immediately
                          setExportFilters(prev => ({
                            ...prev,
                            searchText: newSearchText
                          }));
                        }}
                        className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
                      />
                      <span>
                        {selectedExportConfig && (
                          <ExportMenu
                            model={selectedExportConfig.model}
                            userId={Number(localStorage.getItem("userId")) || 1}
                            fileName={selectedReport.replaceAll(" ", "_")}
                            options={["csv", "excel", "pdf", "print"]}
                            tableRef={tableRef}
                            filters={selectedExportConfig.filters || []}
                            fields={[]}
                            customMethod={selectedExportConfig.customMethod}
                            disabled={loading || totalItems === 0}
                          />
                        )}
                      </span>
                    </div>
                  </FormField>
                }
                subTitle={t("reports.studentInformation.ui.listOfStudents")}
                columns={columns}
                data={reportData}
                loading={loading}
                pageSize={pageSize}
                totalItems={totalItems}
                currentPage={currentPage}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                key={`student-report-${reportData.length}`}
              />
            </div>
          )}

          <CustomPopup
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={t("reports.studentInformation.ui.studentDetails")}
            width="w-fit"
            height="h-fit"
          >
            <CommonTable
              title={t("reports.studentInformation.ui.studentListing")}
              titleRight={
                <FormField>
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      placeholder={t("reports.studentInformation.ui.searchPlaceholder")}
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
                    />
                    <span>
                      {selectedPopUpExportConfig && (
                        <ExportMenu
                          model={selectedPopUpExportConfig?.model}
                          userId={Number(localStorage.getItem("userId")) || 1}
                          fileName={selectedReport.replaceAll(" ", "_")}
                          options={["csv", "excel", "pdf", "print"]}
                          tableRef={popUpTableRef}
                          filters={selectedPopUpExportConfig.filters || []}
                          fields={[]}
                          customMethod={selectedPopUpExportConfig?.customMethod}
                          disabled={loading || totalItems === 0}
                        />
                      )}
                    </span>
                  </div>
                </FormField>
              }
              subTitle={t("reports.studentInformation.ui.listOfStudents")}
              columns={popUpColumns}
              data={modalData}
              loading={loading}
              pageSize={pageSize}
              totalItems={totalPopupItems}
              currentPage={currentPage}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              key={`student-report-${reportData.length}`}
            />
          </CustomPopup>
        </>
      )}
    </Stack>
  );
};

export default StudentInfo;