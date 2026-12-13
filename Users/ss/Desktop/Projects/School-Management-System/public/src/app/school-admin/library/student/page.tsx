"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import { Modal } from "@/components/ui/Modal";
import Stack from "@/components/ui/Stack";
import CustomTable from "@/shared/core/CustomTable";
import { PiStudentFill } from "react-icons/pi";
import { RiEdit2Fill, RiDeleteBin5Fill, RiShareForwardFill, RiAddFill } from "react-icons/ri";
import type { Column } from "@/shared/core/CustomTable";
import { fetchClasses, fetchSections } from "@/lib/api/academics/classes";
import { listStudents } from "@/lib/api/library/student-list";
import { deleteStudent } from "@/lib/api/student-info/student-details";
import { updateStudent, getLibraryMamber, deleteLibraryMember } from "@/lib/api/library/student-list";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { debounce } from 'lodash';
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface ClassSection {
  id: number;
  class_: number;
  "class_.name"?: string;
  section: number;
  "section.name"?: string;
  "tenant.name"?: string;
}

type StudentTableRow = {
  id: number;
  hasLibraryCard: boolean;
  memberId: string;
  libraryCardNo: string;
  admissionNumber: string;
  studentName: string;
  fatherName: string;
  classSection: string;
  dob: string;
  gender: string;
  parentNumber: string;
  email: string;
  status: string;
};

export default function LibraryMembersPage() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<{ id: number; name: string }[]>([]);
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);
  
  // Dropdown search states (for Search button)
  const [searchClass, setSearchClass] = useState<number | null>(null);
  const [searchSection, setSearchSection] = useState<number | null>(null);
  
  // Table search states (for table text input)
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  
  const [students, setStudents] = useState<StudentTableRow[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentTableRow | null>(null);
  
  // Pagination states (matching book page pattern)
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const [showTable, setShowTable] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [libraryCardNo, setLibraryCardNo] = useState("");
  const [studentEditId, setStudentEditId] = useState<number | null>(null);
  const [studentDeleteId, setStudentDeleteId] = useState<number | null>(null);
  const [deleteStudentMember, setDeleteStudentMember] = useState(false);
  const [deleteLibraryMemberId, setDeleteLibraryMemberId] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  
  // Refs for search queries (matching book page pattern)
  const tableSearchQueryRef = useRef("");
  tableSearchQueryRef.current = tableSearchQuery;

  // Debounced table search effect (matching book page pattern)
  useEffect(() => {
    const handleTableSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleTableSearchChange();
    return (): void => {
      handleTableSearchChange.cancel();
    };
  }, [tableSearchQuery]);


  // Example save handler
  const handleSaveLibraryCard = async (e: any) => {
    try {
      await updateStudent(studentEditId ?? 0, {
        library_card_number: libraryCardNo,
      });

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.student.Library card number saved!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      setShowModal(false);
      setLibraryCardNo("");
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } catch (err: any) {
      // Only show toast if the error doesn't already contain a user-friendly message
      // This prevents duplicate toasts when backend sends its own error message
      if (!err?.message || err.message.includes("Error") || err.message.includes("Failed")) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("Library.student.Failed to save library card number")}
            subText={err?.message || t("Library.student.Please try again")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const cls = await fetchClasses();
        setClasses(cls || []);
      } catch (err) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("Library.student.Failed to load classes!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    const fetchSectionsForClass = async () => {
      if (searchClass) {
        setLoadingSections(true);
        try {
          const classSections = await fetchSections([searchClass]);
          if (Array.isArray(classSections) && classSections.length > 0) {
            const sectionList = classSections.flatMap(cs =>
              Array.isArray(cs["sections."])
                ? cs["sections."].map(section => ({
                    id: section.id,
                    name: section.name || "Unknown"
                  }))
                : []
            );
            const uniqueSections = Array.from(
              new Map(sectionList.map(section => [section.id, section])).values()
            );
            setSections(uniqueSections);
          } else {
            setSections([]);
          }
          setSearchSection(null);
        } catch (err) {
          toast.custom((tItem) => (
            <Toast
              type="error"
              message={t("Library.student.Failed to fetch sections!")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
          setSections([]);
        } finally {
          setLoadingSections(false);
        }
      } else {
        setSections([]);
        setSearchSection(null);
      }
    };
    fetchSectionsForClass();
  }, [searchClass]);


  // Common function to build domain filters
  const buildDomainFilters = useCallback((includeTableSearch = false) => {
    const domain: any[] = [["status", "=", "active"]];
    domain.push(["tenant", "=", getCurrentTenantId() ?? null]);
    // Always include class/section filters if selected
    if (searchClass) {
      domain.push(["class_sections.class_", "=", searchClass]);
    }
    if (searchSection) {
      domain.push(["class_sections.section", "=", searchSection]);
    }
    
    // Include table search only if requested
    if (includeTableSearch && tableSearchQueryRef.current && tableSearchQueryRef.current.trim() !== "") {
      domain.push([
        "OR",
        ["library_member_id", "ilike", `%${tableSearchQueryRef.current}%`],
        ["library_card_number", "ilike", `%${tableSearchQueryRef.current}%`],
        ["first_name", "ilike", `%${tableSearchQueryRef.current}%`],
        ["last_name", "ilike", `%${tableSearchQueryRef.current}%`],
        ["admission_no", "ilike", `%${tableSearchQueryRef.current}%`]
      ]);
    }
    
    if (domain.length > 1) {
      return ["AND", ...domain];
    }
  }, [searchClass, searchSection]);


  // Common function to process student data
  const processStudentData = useCallback((data: Record<string, unknown>[]) => {
    return data.map((s: Record<string, unknown>) => {
      let classSection = "";
      if (s.class_ && s.section) {
        const classObj = s["class_."] as Record<string, unknown> | undefined;
        const sectionObj = s["section."] as Record<string, unknown> | undefined;
        const className = (classObj?.name as string) || "";
        const sectionName = (sectionObj?.name as string) || String(s.section);
        classSection = `${className} - ${sectionName}`;
      }
      return {
        id: s.id as number,
        memberId: (s.library_member_id as string) || "—",
        hasLibraryCard: Boolean(s.has_library_card),
        libraryCardNo: (s.library_card_number as string) || "—",
        admissionNumber: (s.admission_no as string) || "—",
        studentName: `${(s.first_name as string) ?? "—"} ${(s.last_name as string) ?? ""}`.trim() || "Unknown",
        fatherName: (s.father_name as string) || "—",
        classSection,
        dob: (s.date_of_birth ? formatTrytonDate(s.date_of_birth) : "") || "—",
        gender: (s.gender as string) || "—",
        parentNumber: (s.mobile_number as string) || "—",
        email: (s.email as string) || "—",
        status: (s.status as string) || "inactive",
      };
    });
  }, []);


  // Handle dropdown search (Search button)
  const handleDropdownSearch = () => {
    // Clear table search when dropdown search is performed
    setTableSearchQuery("");
    // Reset pagination and show table - useEffect will handle data fetching
    setPagination({ page: 1, limit: pagination.limit });
    setShowTable(true);
  };


  // Effect for data fetching (matching book page pattern)
  useEffect(() => {
    if (showTable) {
      const domain = buildDomainFilters(true); // Include table search
      setLoading(true);
      
      listStudents({
        domain,
        page: pagination.page,
        size: pagination.limit,
        fields: [
          "id",
          "has_library_card",
          "library_member_id",
          "library_card_number",
          "admission_no",
          "first_name",
          "last_name",
          "parents.father_name",
          "class_",
          "class_.name",
          "section",
          "section.name",
          "date_of_birth",
          "gender",
          "mobile_number",
          "email",
          "status"
        ]
      })
      .then((res) => {
        const data = Array.isArray(res?.result) ? res.result : [];
        setStudents(processStudentData(data));
        setTotal(res?.count || 0);
      })
      .catch((err) => {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("Library.student.Failed to fetch library members!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      })
      .finally(() => {
        setLoading(false);
      });
    }
  }, [pagination.page, pagination.limit, showTable, tableSearchQuery, searchClass, searchSection, buildDomainFilters, processStudentData, pagination]);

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

  const handleDeleteClick = (student: StudentTableRow) => {
    setStudentToDelete(student);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setDeleteModalOpen(false);
    try {
      await deleteStudent(studentToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.student.Library member deleted!")}
          subText={studentToDelete.studentName || `ID: ${studentToDelete.id}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.student.Failed to delete library member")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setStudentToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setStudentToDelete(null);
  };

  function handleAdd(id: number) {
    setStudentEditId(id);
    setShowModal(true);
  }

  async function handleDeleteMembership(student: number) {
    setStudentDeleteId(student);
    setDeleteStudentMember(true);

    const res = await getLibraryMamber(student);

    if (res.length != 0) {
      setDeleteLibraryMemberId(res[0].id);
    }
  }

  async function handleDeleteMembershipConfirm() {
    const deleteRes = await deleteLibraryMember(deleteLibraryMemberId!);
    setDeleteStudentMember(false);
    if (deleteRes) {
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.student.Library membership deleted successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } else {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.student.Failed to delete library membership")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  }

  const columns: Column<StudentTableRow>[] = [
    {
      header:t("Library.student.Member ID"),
      accessor: "memberId",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.student.Library Card No."),
      accessor: "libraryCardNo",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "140px"
    },
    {
      header: t("Library.student.Adm No."),
      accessor: "admissionNumber",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "100px"
    },
    {
      header: t("Library.student.Student"),
      accessor: "studentName",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "150px"
    },
    {
      header: t("Library.student.Father Name"),
      accessor: "fatherName",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "150px"
    },
    {
      header:t("Library.student.Class - Section"),
      accessor: "classSection",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "140px"
    },
    {
      header: t("Library.student.DOB"),
      accessor: "dob",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "100px"
    },
    {
      header: t("Library.student.Contact No."),
      accessor: "parentNumber",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.student.Email"),
      accessor: "email",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "180px"
    },
    {
      header: t("Library.student.Action"),
      accessor: "action",
      cell: (_: unknown, row: StudentTableRow) => (
        <div className="flex items-center justify-start">
          {row.libraryCardNo !== "—" ? (
            <button
              type="button"
              title={t("Library.student.Surrender Membership")}
              className="cursor-pointer mr-2"
              onClick={() => handleDeleteMembership(row.id)}
            >
              <RiShareForwardFill
                size={22}
                className="text-gray-400 hover:text-[#4E99AD] transform -scale-x-100"
              />
            </button>
          ) : (
            <button
              type="button"
              title={t("Library.student.Add Library Card")}
              className="cursor-pointer mr-2"
              onClick={() => handleAdd(row.id)}
            >
              <RiAddFill
                size={22}
                className="text-gray-400 hover:text-[#4E99AD]"
              />
            </button>
          )}
        </div>
      ),
      minWidth: "100px"
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <PiStudentFill size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {t("Library.student.Search Library Members")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("Library.student.Search Library Members by Class and Section")}
            </div>
          </div>
        </div>
        <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
          <Flex gap={4} className="w-full items-end">
            <div className="flex-1">
              <FormInput
                label={t("Library.student.Class")}
                type="select"
                value={searchClass ?? ""}
                onChange={(value) => setSearchClass(Number(value) || null)}
                placeholder={t("Library.student.All Classes")}
                options={classes.map((c) => ({ value: c.id.toString(), label: c.name }))}
                fullWidth
              />
            </div>
            <div className="flex-1">
              <FormInput
                label={t("Library.student.Section")}
                type="select"
                value={searchSection ?? ""}
                onChange={(value) => setSearchSection(Number(value) || null)}
                disabled={!searchClass || loadingSections}
                placeholder={t("Library.student.All Sections")}
                options={sections.map((s) => ({ value: s.id.toString(), label: s.name }))}
                fullWidth
              />
            </div>
            {/* <div className="flex-1">
              <FormInput
                label="Search By Keyword"
                type="text"
                placeholder="Search by Member ID, Library Card No., Name, Admission No."
                value={searchKeyword}
                onChange={(value) => setSearchKeyword(value as string)}
                fullWidth
              />
            </div> */}
          </Flex>
          <Flex gap={4} className="w-full justify-end pt-2">
            <Button
              type="button"
              text={t("Library.student.Search")}
              onClick={handleDropdownSearch}
              className="bg-[#4E99AD]"
            />
          </Flex>
        </form>
      </section>

      {showTable && (
        <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
          <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
            <div className="flex items-start flex-shrink-0">
              <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
                <PiStudentFill size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.student.Library Members")}</h2>
                <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                  {t("Library.student.List of Library Members")}
                </div>
              </div>
            </div>
            
            <div className="flex flex-1 justify-end items-end gap-4">
              <div className="w-full md:w-auto max-w-lg">
                <FormInput
                  type="text"
                  placeholder={t("Library.student.Search by Member ID, Library Card No., Name, Admission No.")}
                  value={tableSearchQuery}
                  onChange={(value) => setTableSearchQuery(value as string)}
                  fullWidth
                />
              </div>
            </div>

            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.student"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={[
                  "library_member_id",
                  "library_card_number",
                  "admission_no",
                  "first_name",
                  "last_name",
                  "father_name",
                  "class_.name",
                  "section.name",
                  "date_of_birth",
                  "gender",
                  "mobile_number",
                  "email"
                ]}
                options={['csv', 'excel', 'pdf', 'print']}
                tableRef={tableRef}
              />
            </div>
          </Flex>

          <div className="p-4 overflow-x-auto">
            <div ref={tableRef}>
            <CustomTable
              columns={columns}
              data={students}
              loading={loading}
              // currentPage={pagination.page}
              pagination={pagination}
              // pageSize={pagination.limit}
              totalItems={total}
              onPaginationChange={setPagination}
              // onPageChange={(page) => setPagination({ ...pagination, page })}
              // onPageSizeChange={(size) => setPagination({ page: 1, limit: size })}
              className="min-w-[1000px] w-full"
              maxHeight="600px"
            />
            </div>
          </div>
        </section>
      )}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t("Library.student.Are you sure?")}
        message={`This action will delete the library member${studentToDelete ? ` (${studentToDelete.studentName || `ID: ${studentToDelete.id}`})` : ''}. You won’t be able to revert this!`}
        confirmLabel={t("Library.student.Yes, delete it")}
        cancelLabel={t("Library.student.Cancel")}
        type="delete"
      />
      <ConfirmModal
        isOpen={deleteStudentMember}
        onClose={() => setDeleteStudentMember(false)}
        onConfirm={() => deleteLibraryMemberId && handleDeleteMembershipConfirm()}
        title={t("Library.student.Are you sure?")}
        message={t("Library.student.Are You Sure You Want To Surrender Membership?")}
        confirmLabel={t("Library.student.Yes, surrender")}
        cancelLabel={t("Library.student.Cancel")}
        type="delete"
      />
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setLibraryCardNo("");
        }}
        title={t("Library.student.Add Library Member")}
        icon={<PiStudentFill size={30} />}
        subTitle={t("Library.student.Add a new library member")}
        showClose={true}
        size="md"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveLibraryCard(e);
          }}
        >
          <FormInput
            label={t("Library.student.Library Card No.")}
            type="text"
            value={libraryCardNo}
            onChange={(value) => setLibraryCardNo(value as string)}
            placeholder={t("Library.student.Enter library card number")}
            required
            fullWidth
          />

          <Flex gap={3} justify="end">
            <Button
              type="button"
              text={t("Library.student.Cancel")}
              onClick={() => {
                setShowModal(false);
                setLibraryCardNo("");
              }}
            />
            <Button
              type="submit"
              text={t("Library.student.Save")}
              disabled={!libraryCardNo.trim()}
            />
          </Flex>
        </form>
      </Modal>
    </Stack>
  );
}