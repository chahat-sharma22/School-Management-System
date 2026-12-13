"use client";
import React, { useEffect, useState, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { PiStudentFill } from "react-icons/pi";
import { Visibility, Download, Edit } from "@mui/icons-material";
import type { Column } from "@/components/ui/CommonTable";
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { generateStudentCV } from "@/utils/pdfGenerator";
import { readStudent } from "@/lib/api/student-info/student-details";
import toast from "react-hot-toast";
import { CircularProgress } from "@mui/material";
import { Menu } from "lucide-react";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { listStudents } from "@/lib/api/student-info/student-details";
import { listStudentCategories } from "@/lib/api/student-info/student-category";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";

interface ClassSectionSelectorProps {
  id: number;
  name: string;
  sections: number[];
}

interface SectionData {
  id: number;
  name: string;
}

interface StudentData {
  id: number;
  admission_no: string;
  first_name: string;
  last_name: string;
  date_of_birth: any;
  gender: string;
  category: any;
  mobile_number: string;
}

interface StudentResumeData {
  workExperience: WorkExperience[];
  education: Education[];
  technicalSkills: TechnicalSkill[];
  references: Reference[];
  otherDetails: OtherDetails;
}

interface WorkExperience {
  institute: string;
  designation: string;
  year: string;
  location: string;
  details: string;
  id?: number;
}

interface Education {
  course: string;
  university: string;
  year: string;
  details: string;
  id?: number;
}

interface TechnicalSkill {
  category: string;
  details: string;
  id?: number;
}

interface OtherDetails {
  designation: string;
  about: string;
  id?: number;
}

interface Reference {
  name: string;
  relation: string;
  age: string;
  profession: string;
  contact: string;
  id?: number;
}

interface ApiResumeItem {
  id: number;
  student: number;
  section_type: string;
  institute?: string;
  designation?: string;
  year?: string;
  location?: string;
  course?: string;
  university?: string;
  skill_category?: string;
  name?: string;
  relation?: string;
  age?: number;
  profession?: string;
  contact?: string;
  details?: string;
  about?: string;
}

type ComponentMode = "view-edit" | "download" | "custom";

interface ClassSectionSelectorComponentProps {
  mode?: ComponentMode;
  title?: string;
  onActionClick?: (studentId: number, studentData: StudentData) => void;
  customActionButton?: (student: StudentData) => React.ReactNode;
  showTable?: boolean;
  autoFetchStudents?: boolean;
}

type StudentTableRow = {
  id: number;
  admissionNumber: string;
  studentName: string;
  dob: string;
  gender: string;
  category: string;
  parentNumber: string;
  status: string;
};

const ClassSectionSelector: React.FC<ClassSectionSelectorComponentProps> = ({
  mode = "view-edit",
  title = "Class and Section Selector",
  onActionClick,
  customActionButton,
  showTable = true,
  autoFetchStudents = false
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [classes, setClasses] = useState<ClassSectionSelectorProps[]>([]);
  const [sections, setSections] = useState<SectionData[]>([]);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [loading, setLoading] = useState(false);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showStudentsTable, setShowStudentsTable] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const cls = await fetchClasses();
        setClasses(cls || []);
        const catRes = await listStudentCategories();
        let cats: { id: number; name: string }[] = [];
        if (Array.isArray(catRes)) {
          cats = catRes;
        } else if (catRes && Array.isArray(catRes.result)) {
          cats = catRes.result;
        }
        setCategories(cats || []);
      } catch (error) {
        toast.error(t("classSectionSelector.toast.loadClassesError"));
      }
    };
    fetchInitialData();
  }, [t]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(
        ["tenant", "=", Number(tenantId)],
        ["status", "=", "active"],
        ["class_", "=", selectedClass],
        ["section", "=", selectedSection]
      );
    }
    if (search) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["admission_no", "ilike", `%${search}%`],
            ["first_name", "ilike", `%${search}%`],
            ["last_name", "ilike", `%${search}%`],
            ["gender", "ilike", `%${search}%`],
            ["category.name", "ilike", `%${search}%`]
          ]
        ]
      ]);
    }
    return filters;
  };

  useEffect(() => {
    const fetchSectionsForClass = async () => {
      if (!selectedClass) {
        setSections([]);
        return;
      }

      setSectionLoading(true);
      try {
        const classSections = await fetchSections([selectedClass]);
        if (Array.isArray(classSections) && classSections.length > 0) {
          const sectionList = classSections.flatMap((cs) =>
            Array.isArray(cs["sections."])
              ? cs["sections."].map((section) => ({
                  id: section.id,
                  name: section.name || "Unknown"
                }))
              : []
          );

          const uniqueSections = Array.from(new Map(sectionList.map((s) => [s.id, s])).values());

          setSections(uniqueSections);
        } else {
          setSections([]);
        }
      } catch (error) {
        toast.error(t("classSectionSelector.toast.loadSectionsError"));
      } finally {
        setSectionLoading(false);
      }
    };

    fetchSectionsForClass();
  }, [selectedClass, t]);

  const fetchStudents = async (page = 1, size = 10) => {
    if (!selectedClass || !selectedSection) return;

    setStudentsLoading(true);
    try {
      const domain: any[] = [["status", "=", "active"]];
      domain.push(["class_sections.class_", "=", selectedClass]);
      domain.push(["class_sections.section", "=", selectedSection]);

      const res = await listStudents({ domain, page, size });
      const data = Array.isArray(res?.result) ? res.result : [];

      setStudents(
        data.map((s: Record<string, any>) => {
          let categoryName = "";
          if (s.category) {
            const found = categories.find((cat) => cat.id === s.category);
            categoryName = found ? found.name : String(s.category);
          }
          return {
            id: s.id,
            admission_no: s.admission_no || "",
            first_name: s.first_name || "",
            last_name: s.last_name || "",
            date_of_birth: s.date_of_birth || "",
            gender: s.gender || "",
            category: categoryName || "",
            mobile_number: s.mobile_number || ""
          };
        })
      );

      setTotalItems(res?.count || 0);
      setCurrentPage(page);
      setPageSize(size);
      setShowStudentsTable(true);
    } catch (error) {
      toast.error(t("classSectionSelector.toast.fetchStudentsError"));
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    if (autoFetchStudents && selectedSection) {
      fetchStudents(1, pageSize);
    } else if (autoFetchStudents && selectedSection) {
      setShowStudentsTable(true);
    }
  }, [selectedSection, autoFetchStudents, t]);

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && selectedSection && !autoFetchStudents) {
      fetchStudents(1, pageSize);
    }
  };

  const handleClassChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const classId = event.target.value ? parseInt(event.target.value) : null;
    setSelectedClass(classId);
    setSelectedSection(null);
    setStudents([]);
    setShowStudentsTable(false);
    setError(null);
    setSearchTerm("");
  };

  const handleSectionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const sectionId = event.target.value ? parseInt(event.target.value) : null;
    setSelectedSection(sectionId);
    if (!autoFetchStudents) {
      setStudents([]);
      setShowStudentsTable(false);
    }
    setError(null);
    setSearchTerm("");
  };

  const handleSearch = () => {
    if (!selectedClass || !selectedSection) {
      toast.error(t("classSectionSelector.toast.selectClassSection"));
      return;
    }
    fetchStudents(1, pageSize);
  };

  const handleViewStudentDetails = (studentId: number) => {
    router.push(`/school-admin/student-cv/build-cv/${studentId}`);
  };

  const handleDownloadCV = async (studentId: number) => {
    try {
      const studentResponse = await readStudent(studentId);
      const studentData = studentResponse[0];

      if (!studentData) {
        throw new Error("Student data not found");
      }

      let normalizedCategory = "";
      const rawCategory = studentData?.category;
      if (typeof rawCategory === "number") {
        const found = categories.find((c) => c.id === rawCategory);
        normalizedCategory = found?.name || "";
      } else if (typeof rawCategory === "object" && rawCategory !== null) {
        normalizedCategory = rawCategory.name || "";
      } else if (typeof rawCategory === "string") {
        normalizedCategory = rawCategory;
      }

      const parentsRaw = (studentData as any)["parents."] || (studentData as any).parents || [];
      const parent = Array.isArray(parentsRaw) && parentsRaw.length > 0 ? parentsRaw[0] : {};

      const studentDataForCV = {
        ...studentData,
        category: normalizedCategory,
        father_name: parent.father_name || "",
        father_phone: parent.father_phone || "",
        father_occupation: parent.father_occupation || "",
        father_photo_filename: parent.father_photo_filename || "",
        father_photo_url: parent.father_photo_url || null,
        mother_name: parent.mother_name || "",
        mother_phone: parent.mother_phone || "",
        mother_occupation: parent.mother_occupation || "",
        mother_photo_filename: parent.mother_photo_filename || "",
        mother_photo_url: parent.mother_photo_url || null,
        guardian_is: parent.guardian_is || "",
        guardian_name: parent.guardian_name || "",
        guardian_relation: parent.guardian_relation || "",
        guardian_email: parent.guardian_email || "",
        guardian_phone: parent.guardian_phone || "",
        guardian_occupation: parent.guardian_occupation || "",
        guardian_address: parent.guardian_address || "",
        guardian_photo_filename: parent.guardian_photo_filename || "",
        guardian_photo_url: parent.guardian_photo_url || null
      } as any;

      const resumeData = await fetchResumeData(studentId);

      await generateStudentCV(studentDataForCV, resumeData);

      toast.success(t("classSectionSelector.toast.cvDownloadSuccess"));
    } catch (error) {
      console.error("Error downloading CV:", error);
      toast.error(t("classSectionSelector.toast.cvDownloadError"));
    }
  };

  const fetchResumeData = async (studentId: number): Promise<StudentResumeData> => {
    try {
      const payload = {
        id: 101,
        method: "model.school.student.resume.search_read",
        params: [
          [["student", "=", studentId]],
          0,
          100,
          null,
          [
            "id",
            "student",
            "section_type",
            "institute",
            "designation",
            "year",
            "location",
            "course",
            "university",
            "skill_category",
            "name",
            "relation",
            "age",
            "profession",
            "contact",
            "details",
            "about",
            "tenant"
          ],
          {}
        ],
        jsonrpc: "2.0"
      };

      const response = (await trytonApiCall(payload)) as ApiResumeItem[];

      if (!response || response.length === 0) {
        return {
          workExperience: [],
          education: [],
          technicalSkills: [],
          references: [],
          otherDetails: { designation: "", about: "" }
        };
      }

      return processResumeData(response);
    } catch (error) {
      console.error("Error fetching resume data:", error);
      return {
        workExperience: [],
        education: [],
        technicalSkills: [],
        references: [],
        otherDetails: { designation: "", about: "" }
      };
    }
  };

  const processResumeData = (apiData: ApiResumeItem[]): StudentResumeData => {
    const workExperience: WorkExperience[] = [];
    const education: Education[] = [];
    const technicalSkills: TechnicalSkill[] = [];
    const references: Reference[] = [];
    let otherDetails: OtherDetails = { designation: "", about: "" };

    const uniqueData = new Map();
    apiData.forEach((item) => {
      if (!uniqueData.has(item.id)) {
        uniqueData.set(item.id, item);
      }
    });

    const uniqueApiData = Array.from(uniqueData.values());

    uniqueApiData.forEach((item) => {
      switch (item.section_type) {
        case "work_experience":
          workExperience.push({
            institute: item.institute || "",
            designation: item.designation || "",
            year: item.year || "",
            location: item.location || "",
            details: item.details || "",
            id: item.id
          });
          break;

        case "education":
          education.push({
            course: item.course || "",
            university: item.university || "",
            year: item.year || "",
            details: item.details || "",
            id: item.id
          });
          break;

        case "technical_skill":
          technicalSkills.push({
            category: item.skill_category || "",
            details: item.details || "",
            id: item.id
          });
          break;

        case "reference":
          references.push({
            name: item.name || "",
            relation: item.relation || "",
            age: item.age?.toString() || "",
            profession: item.profession || "",
            contact: item.contact || "",
            id: item.id
          });
          break;

        case "other_details":
          otherDetails = {
            designation: item.designation || "",
            about: item.about || "",
            id: item.id
          };
          break;
      }
    });

    return {
      workExperience,
      education,
      technicalSkills,
      references,
      otherDetails
    };
  };

  const handleEditStudent = (studentId: number) => {
    router.push(`/school-admin/students/edit/${studentId}`);
  };

  const handleActionClick = (student: StudentData) => {
    if (onActionClick) {
      onActionClick(student.id, student);
      return;
    }

    switch (mode) {
      case "view-edit":
        handleViewStudentDetails(student.id);
        break;
      case "download":
        handleDownloadCV(student.id);
        break;
      default:
        break;
    }
  };

  const filteredStudents = students.filter((student) => {
    if (!searchTerm) return true;

    const searchLower = searchTerm.toLowerCase();
    return (
      student.admission_no.toLowerCase().includes(searchLower) ||
      student.first_name.toLowerCase().includes(searchLower) ||
      student.last_name.toLowerCase().includes(searchLower) ||
      `${student.first_name} ${student.last_name}`.toLowerCase().includes(searchLower) ||
      student.gender.toLowerCase().includes(searchLower) ||
      (student.category?.name || "").toLowerCase().includes(searchLower) ||
      student.mobile_number.includes(searchTerm)
    );
  });

  const getActionCell = (_: unknown, row: StudentTableRow) => {
    const student = students.find((s) => s.id === row.id);
    if (!student) return null;

    if (customActionButton) {
      return customActionButton(student);
    }

    switch (mode) {
      case "view-edit":
        return (
          <div className="flex items-center justify-start space-x-2">
            <button
              type="button"
              title={t("classSectionSelector.actionTitles.addEdit")}
              className="cursor-pointer flex items-center justify-center w-full"
              onClick={() => handleViewStudentDetails(student.id)}
            >
              <Menu className="text-[#4E99AD] hover:text-[#4E99AD]" />
            </button>
          </div>
        );
      case "download":
        return (
          <button
            type="button"
            title={t("classSectionSelector.actionTitles.downloadCV")}
            className="cursor-pointer flex items-center justify-center w-full"
            onClick={() => handleDownloadCV(student.id)}
          >
            <Download className="text-[#4E99AD] hover:text-[#4E99AD]" />
          </button>
        );
      default:
        return null;
    }
  };

  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("en-GB");
  }

  function formatTrytonDate(date: any): string {
    if (typeof date === "string") {
      return formatDate(date);
    }
    if (typeof date === "object" && date?.__class__ === "date" && date.year && date.month && date.day) {
      const dd = String(date.day).padStart(2, "0");
      const mm = String(date.month).padStart(2, "0");
      return `${dd}/${mm}/${date.year}`;
    }
    return "";
  }

  const getCategoryName = (category: any) => {
    if (typeof category === "object" && category !== null) {
      return category.name || "N/A";
    }
    return category || "N/A";
  };

  const studentsData: StudentTableRow[] = filteredStudents.map((student) => ({
    id: student.id,
    admissionNumber: student.admission_no,
    studentName: `${student.first_name} ${student.last_name}`.trim(),
    dob: (student.date_of_birth ? formatTrytonDate(student.date_of_birth) : "") || "",
    gender: student.gender,
    category: getCategoryName(student.category),
    parentNumber: student.mobile_number,
    status: "active"
  }));

  const columns: Column<StudentTableRow>[] = [
    { header: t("classSectionSelector.columns.admissionNo"), accessor: "admissionNumber" },
    { header: t("classSectionSelector.columns.studentName"), accessor: "studentName" },
    { header: t("classSectionSelector.columns.dob"), accessor: "dob" },
    { header: t("classSectionSelector.columns.gender"), accessor: "gender" },
    { header: t("classSectionSelector.columns.category"), accessor: "category" },
    { header: t("classSectionSelector.columns.mobile"), accessor: "parentNumber" },
    {
      header:
        mode === "download" ? t("classSectionSelector.columns.downloadCV") : t("classSectionSelector.columns.actions"),
      accessor: "action",
      cell: getActionCell
    }
  ];

  return (
    <Stack gap={6} onKeyPress={handleKeyPress}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("classSectionSelector.title")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("classSectionSelector.subTitle")}
            </div>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("classSectionSelector.classLabel")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] disabled:opacity-60"
                value={selectedClass ?? ""}
                onChange={handleClassChange}
                disabled={loading}
              >
                <option value="">{t("classSectionSelector.classLabel")}...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label={t("classSectionSelector.sectionLabel")} required className="flex-1">
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] disabled:opacity-60"
                value={selectedSection ?? ""}
                onChange={handleSectionChange}
                disabled={!selectedClass || sectionLoading || sections.length === 0}
              >
                <option value="">{t("classSectionSelector.sectionLabel")}...</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>

              {selectedClass && !sectionLoading && sections.length === 0 && (
                <div className="text-sm text-amber-700 mt-1">{t("classSectionSelector.noSections")}</div>
              )}
            </FormField>
          </Flex>
          <Flex gap={4} className="w-full justify-end">
            {!autoFetchStudents ? (
              <Button
                type="button"
                text={t("classSectionSelector.loadButton")}
                onClick={handleSearch}
                disabled={!selectedClass || !selectedSection || studentsLoading || sectionLoading}
              />
            ) : null}
          </Flex>
          {selectedSection && !autoFetchStudents && (
            <div
              className="w-full text-center text-amber-800"
              dangerouslySetInnerHTML={{ __html: t("classSectionSelector.enterHint") }}
            />
          )}
        </form>
      </section>
      {showTable && showStudentsTable && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
                <PiStudentFill size={26} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t("classSectionSelector.studentsTitle")}</h2>
                <p className="text-[12.5px] text-gray-400">{t("classSectionSelector.studentsSubTitle")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
              <Input
                type="text"
                placeholder={t("classSectionSelector.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.student"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={[
                  "admission_no",
                  "first_name",
                  "last_name",
                  "date_of_birth",
                  "gender",
                  "category.name",
                  "mobile_number"
                ]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(searchTerm)}
                disabled={loading || filteredStudents.length === 0}
              />
            </div>
          </div>

          <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={studentsData}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredStudents.length}
              onPageChange={(page) => fetchStudents(page, pageSize)}
              onPageSizeChange={(size) => fetchStudents(1, size)}
              loading={loading}
            />
          </div>
        </div>
      )}

      {showTable && selectedSection && !showStudentsTable && !studentsLoading && (
        <div className="text-center py-8 text-gray-500">{t("classSectionSelector.noStudents")}</div>
      )}
      {studentsLoading && (
        <div className="text-center py-8">
          <CircularProgress />
          <div className="mt-4 text-gray-600">{t("classSectionSelector.loading")}</div>
        </div>
      )}
    </Stack>
  );
};

export default ClassSectionSelector;
