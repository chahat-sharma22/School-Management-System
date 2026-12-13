"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import Flex from "@/components/ui/Flex";
import { Modal } from "@/components/ui/Modal";
import Stack from "@/components/ui/Stack";
import CustomTable from "@/shared/core/CustomTable";
import { RiShieldUserLine, RiAddFill, RiShareForwardFill } from "react-icons/ri";
import type { Column } from "@/shared/core/CustomTable";
import { listStaffWithRole, updateStaff, getLibraryMember, deleteLibraryMember } from "@/lib/api/library/teacher-list";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { debounce } from 'lodash';
import { useTranslation } from "react-i18next";

type StaffTableRow = {
  id: number;
  hasLibraryCard: boolean;
  memberId: string;
  libraryCardNo: string;
  staffName: string;
  email: string;
  phone: string;
  dob: string;
  status: string;
};

export default function StaffDirectoryPage() {
  const { t } = useTranslation();
  // Table search states (for table text input)
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  
  const [staff, setStaff] = useState<StaffTableRow[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<StaffTableRow | null>(null);
  
  // Pagination states (matching student page pattern)
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const [showModal, setShowModal] = useState(false);
  const [libraryCardNo, setLibraryCardNo] = useState("");
  const [staffEditId, setStaffEditId] = useState<number | null>(null);
  const [staffDeleteId, setStaffDeleteId] = useState<number | null>(null);
  const [deleteStaffMember, setDeleteStaffMember] = useState(false);
  const [deleteLibraryMemberId, setDeleteLibraryMemberId] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  
  // Refs for search queries (matching student page pattern)
  const tableSearchQueryRef = useRef("");
  tableSearchQueryRef.current = tableSearchQuery;

  // Debounced table search effect (matching student page pattern)
  useEffect(() => {
    const handleTableSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleTableSearchChange();
    return (): void => {
      handleTableSearchChange.cancel();
    };
  }, [tableSearchQuery]);


  // Common function to process staff data
  const processStaffData = useCallback((data: Record<string, unknown>[]) => {
    return data.map((s: Record<string, unknown>) => {
      const capitalize = (str: string) =>
        str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
      const fullName = `${capitalize((s.first_name as string) || "")} ${capitalize(
        (s.last_name as string) || ""
      )}`.trim();
      
      return {
        id: s.id as number,
        memberId: (s.library_member_id as string) || "—",
        hasLibraryCard: Boolean(s.library_card_number),
        libraryCardNo: (s.library_card_number as string) || "—",
        staffName: fullName || "Unknown",
        email: (s.email as string) || "—",
        phone: (s.phone as string) || "—",
        dob: (s.date_of_birth ? formatTrytonDate(s.date_of_birth) : "") || "—",
        status: (s.status as string) || "inactive",
      };
    });
  }, []);

  // Effect for data fetching (matching student page pattern)
  useEffect(() => {
    setLoading(true);
    
    listStaffWithRole({
      offset: (pagination.page - 1) * pagination.limit,
      limit: pagination.limit,
      search: tableSearchQueryRef.current.trim(),
    })
    .then((res) => {
      const data = Array.isArray(res?.result) ? res.result : [];
      setStaff(processStaffData(data));
      setTotal(res?.count || 0);
    })
    .catch((err) => {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.teacher.Failed to fetch staff members!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    })
    .finally(() => {
      setLoading(false);
    });
  }, [pagination.page, pagination.limit, tableSearchQuery, processStaffData, pagination]);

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

  // Example save handler
  const handleSaveLibraryCard = async (e: any) => {
    try {
      await updateStaff(staffEditId ?? 0, {
        library_card_number: libraryCardNo,
      });

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.teacher.Library card number saved!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      setShowModal(false);
      setLibraryCardNo("");
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.teacher.Failed to save library card number")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleDeleteClick = (staff: StaffTableRow) => {
    setStaffToDelete(staff);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!staffToDelete) return;
    setDeleteModalOpen(false);
    try {
      // Note: This would need a delete staff API call
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.teacher.Staff member deleted!")}
          subText={staffToDelete.staffName || `ID: ${staffToDelete.id}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.teacher.Failed to delete staff member")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setStaffToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setStaffToDelete(null);
  };

  function handleAdd(id: number) {
    setStaffEditId(id);
    setShowModal(true);
  }

  async function handleDeleteMembership(staff: number) {
    setStaffDeleteId(staff);
    setDeleteStaffMember(true);

    const res = await getLibraryMember(staff);

    if (res.length != 0) {
      setDeleteLibraryMemberId(res[0].id);
    }
  }

  async function handleDeleteMembershipConfirm() {
    const deleteRes = await deleteLibraryMember(deleteLibraryMemberId!);
    setDeleteStaffMember(false);
    if (deleteRes) {
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("Library.teacher.Library membership deleted successfully!")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // Trigger data refetch by updating pagination
      setPagination(prev => ({ ...prev }));
    } else {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Library.teacher.Failed to delete library membership")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  }

  const columns: Column<StaffTableRow>[] = [
    {
      header: t("Library.teacher.Member ID"),
      accessor: "memberId",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.teacher.Library Card No."),
      accessor: "libraryCardNo",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "140px"
    },
    {
      header: t("Library.teacher.Staff Name"),
      accessor: "staffName",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "150px"
    },
    {
      header: t("Library.teacher.Email"),
      accessor: "email",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "180px"
    },
    {
      header: t("Library.teacher.Phone"),
      accessor: "phone",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "120px"
    },
    {
      header: t("Library.teacher.DOB"),
      accessor: "dob",
      cell: (value: any) => <span className="text-[13.5px] text-gray-600">{value || "—"}</span>,
      minWidth: "100px"
    },
    {
      header: t("Library.teacher.Action"),
      accessor: "action",
      cell: (_: unknown, row: StaffTableRow) => (
        <div className="flex items-center justify-start">
          {row.libraryCardNo !== "—" ? (
            <button
              type="button"
              title={t("Library.teacher.Surrender Membership")}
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
              title={t("Library.teacher.dd Library Card")}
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
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <RiShieldUserLine size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("Library.teacher.Staff Members")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("Library.teacher.List of Staff Members")}
              </div>
            </div>
          </div>
          
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormInput
                type="text"
                placeholder={t("Library.teacher.Search by Member ID, Library Card No., Name, Email, Phone")}
                value={tableSearchQuery}
                onChange={(value) => setTableSearchQuery(value as string)}
                fullWidth
              />
            </div>
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.staff"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "library_member_id",
                "library_card_number",
                "first_name",
                "last_name",
                "email",
                "phone",
                "date_of_birth"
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
            data={staff}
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

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title={t("Library.teacher.re you sure?")}
        message={`This action will delete the staff member${staffToDelete ? ` (${staffToDelete.staffName || `ID: ${staffToDelete.id}`})` : ''}. You won't be able to revert this!`}
        confirmLabel={t("Library.teacher.Yes, delete it")}
        cancelLabel={t("Library.teacher.Cancel")}
        type="delete"
      />
      <ConfirmModal
        isOpen={deleteStaffMember}
        onClose={() => setDeleteStaffMember(false)}
        onConfirm={() => deleteLibraryMemberId && handleDeleteMembershipConfirm()}
        title={t("Library.teacher.Are you sure?")}
        message={t("Library.teacher.Are You Sure You Want To Surrender Membership?")}
        confirmLabel={t("Library.teacher.Yes, surrender")}
        cancelLabel={t("Library.teacher.Cancel")}
        type="delete"
      />
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={t("Library.teacher.Add Library Member")}
        icon={<RiShieldUserLine size={30} />}
        subTitle={t("Library.teacher.Add a new library member")}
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
            label={t("Library.teacher.Library Card No.")}
            type="text"
            value={libraryCardNo}
            onChange={(value) => setLibraryCardNo(value as string)}
            placeholder={t("Library.teacher.Enter library card number")}
            required
            fullWidth
          />

          <Flex gap={3} justify="end">
            <Button
              type="button"
              text={t("Library.teacher.Cancel")}
              onClick={() => setShowModal(false)}
            />
            <Button
              type="submit"
              text={t("Library.teacher.Save")}
              disabled={!libraryCardNo.trim()}
            />
          </Flex>
        </form>
      </Modal>
    </Stack>
  );
}