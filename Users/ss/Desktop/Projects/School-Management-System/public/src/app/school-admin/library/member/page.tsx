"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import { Modal } from "@/components/ui/Modal";
import Stack from "@/components/ui/Stack";
import CustomTable from "@/shared/core/CustomTable";
import { RiShieldUserLine} from "react-icons/ri";
import { MdOutlineLogout } from "react-icons/md";
import type { Column } from "@/shared/core/CustomTable";
import { listLibraryMembers, updateStaff, getLibraryMember, deleteLibraryMember } from "@/lib/api/library/member";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { debounce } from 'lodash';
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

type MemberTableRow = {
  id: number;
  hasLibraryCard: boolean;
  memberId: string;
  libraryCardNo: string;
  memberName: string;
  email: string;
  phone: string;
  admissionNo: string;
  memberType: string;
  staffId: number | null;
  studentId: number | null;
};

export default function LibraryMemberPage() {
  const { t } = useTranslation();
  // Table search states (for table text input)
  const router = useRouter();
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  
  const [members, setMembers] = useState<MemberTableRow[]>([]);
  
  // Pagination states (matching teacher page pattern)
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  
const tableRef = useRef<HTMLDivElement>(null);
  
  // Refs for search queries (matching teacher page pattern)
  const tableSearchQueryRef = useRef("");
  tableSearchQueryRef.current = tableSearchQuery;

  // Debounced table search effect (matching teacher page pattern)
  useEffect(() => {
    const handleTableSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleTableSearchChange();
    return (): void => {
      handleTableSearchChange.cancel();
    };
  }, [tableSearchQuery]);

  // Common function to process member data
  const processMemberData = useCallback((data: Record<string, unknown>[]) => {
    return data.map((m: Record<string, unknown>) => {
      const capitalizeFirstLetter = (str: string) => {
        if (!str || str === "—") return str;
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
      };
      
      return {
        id: m.id as number,
        memberId: (m.member_id as string) || "—",
        hasLibraryCard: Boolean(m.library_card_no),
        libraryCardNo: (m.library_card_no as string) || "—",
        memberName: (m.name as string) || "—",
        email: (m.email as string) || "—",
        phone: (m.phone as string) || "—",
        admissionNo: (m.admission_no as string) || "—",
        memberType: capitalizeFirstLetter((m.member_type as string) || "—"),
        staffId: (m.staff as number) || null,
        studentId: (m.student as number) || null,
      };
    });
  }, []);

  // Effect for data fetching (matching teacher page pattern)
  useEffect(() => {
    setLoading(true);
    
    listLibraryMembers({
      offset: (pagination.page - 1) * pagination.limit,
      limit: pagination.limit,
      search: tableSearchQueryRef.current.trim(),
    })
    .then((res) => {
      const data = Array.isArray(res?.result) ? res.result : [];
      setMembers(processMemberData(data));
      setTotal(res?.count || 0);
    })
    .catch((err) => {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.Issue.Failed to fetch library members!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    })
    .finally(() => {
      setLoading(false);
    });
  }, [pagination.page, pagination.limit, tableSearchQuery, processMemberData, pagination]);

  const columns: Column<MemberTableRow>[] = [
    {
      header: t("Library.Issue.Member ID"),
      accessor: "memberId",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.Issue.LibraryCard"),
      accessor: "libraryCardNo",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "140px"
    },
    {
      header: t("Library.Issue.Admission No."),
      accessor: "admissionNo",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.Issue.Name"),
      accessor: "memberName",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "150px"
    },
    {
      header: t("Library.Issue.Email"),
      accessor: "email",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "180px"
    },
    {
      header: t("Library.Issue.Phone"),
      accessor: "phone",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.Issue.Member Type"),
      accessor: "memberType",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.Issue.Action"),
      accessor: "action",
      cell: (_: unknown, row: MemberTableRow) => (
        <div className="flex items-center justify-start">
            <button
              type="button"
              title={t("Library.Issue.Issue Book")}
              className="cursor-pointer mr-2"
              onClick={() => handleIssueBook(row)}
            >
              <MdOutlineLogout
                size={22}
                className="text-gray-400 hover:text-[#4E99AD]"
              />
            </button>
        </div>
      ),
      minWidth: "100px"
    },
  ];

  function handleIssueBook(row: MemberTableRow) {
    const type = row.memberType.toLowerCase();
    // Use the appropriate ID based on member type
    const actualId = type === 'student' ? row.studentId : row.staffId;
    
    if (!actualId) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.Issue.Invalid member ID for issue book operation!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }
    
    // Pass both the actual ID (student/staff) and the library member ID
    router.push(`/school-admin/library/member/issue/${actualId}?type=${type}&memberId=${row.id}`);
  }

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <RiShieldUserLine size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.Issue.Library Members")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Library.Issue.List of Library Members")}
              </div>
            </div>
          </div>
          
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormInput
                type="text"
                placeholder={t("Library.Issue.Search by Member ID, Library Card No., Name, Email, Phone")}
                value={tableSearchQuery}
                onChange={(value) => setTableSearchQuery(value as string)}
                fullWidth
              />
            </div>
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.library.member"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "member_id",
                "library_card_no",
                "name",
                "email",
                "phone",
                "admission_no",
                "member_type"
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
            data={members}
            loading={loading}
            // currentPage={pagination.page}
            pagination = {pagination}
            // pageSize={pagination.limit}
            totalItems={total}
            onPaginationChange={setPagination}
            // onPageSizeChange={(size) => setPagination({ page: 1, limit: size })}
            className="min-w-[1000px] w-full"
            maxHeight="600px"
          />
          </div>
        </div>
      </section>
    </Stack>
  );
}