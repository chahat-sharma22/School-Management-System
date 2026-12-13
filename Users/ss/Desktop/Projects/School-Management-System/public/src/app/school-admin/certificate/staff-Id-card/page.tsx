"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdCardMembership } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiListView } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import ExportMenu from "@/components/ui/ExportMenu";
import { fetchStaffIDCardTemplates, fetchStaffIDCardsCount, previewStaffIdCard, deleteStaffIDCards } from "@/lib/api/certificate/staff-Id-card";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

export default function StudentIdCardListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [studentCertificates, setStudentCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [studentCertificatesDelete, setStudentCertificatesDelete] =
    useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Certificate", "Staff ID Card");


  useEffect(() => {
    loadStudentCertificates();
  }, [currentPage, pageSize, search]);

  const loadStudentCertificates = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;
      const filters = search
        ? [
          [
            "OR",
            ["name", "ilike", `%${search}%`],
            ["background_filename", "ilike", `%${search}%`],
          ],
        ]
        : [];

      const [dataRes, countRes] = await Promise.all([
        fetchStaffIDCardTemplates(offset, pageSize, filters),
        fetchStaffIDCardsCount(filters),
      ]);

      let records: any[] = [];
      let total = 0;

      if (Array.isArray(dataRes)) {
        records = dataRes;
      } else if (dataRes?.result && Array.isArray(dataRes.result)) {
        records = dataRes.result;
      }

      if (typeof countRes === "number") {
        total = countRes;
      } else if (countRes?.result) {
        total = countRes.result;
      }

      setStudentCertificates(records);
      setTotalItems(total);
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("certificate.staffIdCard.toast.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const deleteStudentIDCard = async (id: number) => {
    setLoading(true);
    try {
      await deleteStaffIDCards(id);
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: t("certificate.staffIdCard.table.idCardTitle"),
      accessor: "name",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>,
    },
    {
      header: t("certificate.staffIdCard.table.backgroundImage"),
      accessor: "background_image",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => (
        <div className="text-sm">
          {row.background_url ? (
            <div className="flex items-center gap-2">
              <img
                src={row.background_url}
                alt="Background"
                className="w-12 h-12 object-cover rounded border"
              />
              {row.background_filename && (
                <span className="text-xs text-gray-500 max-w-20 truncate"></span>
              )}
            </div>
          ) : (
            "--"
          )}
        </div>
      ),
    },
    {
      header: t("certificate.staffIdCard.table.designType"),
      accessor: "design_type",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.design_type}</div>,
    },
    {
      header: t("certificate.staffIdCard.table.action"),
      accessor: "action",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-2">
          {actions?.includes("VIEW") && (
            <button
              title={t("certificate.staffIdCard.table.view")}
              onClick={() => handlePreview(row.id)}
              className="cursor-pointer"
            >
              <RiListView
                size={20}
                className="text-gray-400 hover:text-[#4E99AD]"
              />
            </button>
          )}
          {actions?.includes("EDIT") && (
            <button
              title={t("certificate.staffIdCard.table.edit")}
              onClick={() => router.push(`staff-Id-card/edit/${row.id}`)}
              className="cursor-pointer"
            >
              <RiEdit2Fill
                size={20}
                className="text-gray-400 hover:text-lime-600"
              />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button
              title={t("certificate.staffIdCard.table.delete")}
              onClick={() => handleDeleteClick(row)}
              className="cursor-pointer"
            >
              <RiDeleteBin5Fill
                size={20}
                className="text-gray-400 hover:text-red-700"
              />
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    setCurrentPage(1);
  };

  const handleDeleteClick = (item: any) => {
    setStudentCertificatesDelete(item);
    setDeleteConfirmOpen(true);
  };

  const handlePreview = async (id: number) => {
    setPreviewLoading(true);
    setPreviewHtml("");
    setPreviewOpen(true);
    try {
      const response = await previewStaffIdCard(id);

      if (response.success && response.pdf_base64) {
        const base64String = response.pdf_base64;
        if (!base64String) throw new Error("Empty base64 string received");

        const pdfDataUrl = `data:application/pdf;base64,${base64String}`;
        setPreviewHtml(pdfDataUrl);
      } else {
        throw new Error("No PDF data found in response");
      }
    } catch (err: any) {
      console.error("Preview Error:", err);
      setPreviewOpen(false);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("certificate.staffIdCard.toast.renderFailed")}
          subText={err?.message || "Unknown error occurred"}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setPreviewLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!studentCertificatesDelete) return;
    setLoading(true);
    try {
      await deleteStudentIDCard(studentCertificatesDelete.id);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("certificate.staffIdCard.toast.deleted")}
          subText={studentCertificatesDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      await loadStudentCertificates();
      setStudentCertificatesDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={4}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdCardMembership size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("certificate.staffIdCard.list.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("certificate.staffIdCard.list.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("certificate.staffIdCard.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {actions?.includes("ADD") && (
              <Button
              text={t("common.add")}
              onClick={() => router.push("staff-Id-card/add")}
              className="mb-2 h-10 px-6 bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white"
            />
            )}
          </div>
          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.staff.idcard.template"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "name",
                "design_type"
              ]}
              fileName="staff_idCard_templates"
              options={['csv', 'excel', 'pdf', 'print']}
              tableRef={tableRef}
              disabled={loading || studentCertificates.length === 0}
            />
          </div>
        </Flex>

        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("certificate.staffIdCard.list.loading")}
            </div>
          ) : studentCertificates.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
              <CommonTable
                columns={columns}
                data={studentCertificates}
                loading={loading}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={totalItems}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("certificate.staffIdCard.list.noCardsFound")}
            </div>
          )}
        </div>
      </section>

      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        size="full"
      >
        {previewLoading ? (
          <div className="relative min-h-[70vh] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-[#4E99AD] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : previewHtml ? (
          <div className="flex flex-col w-full h-[80vh] md:h-[90vh]">
            <iframe
              id="pdf-preview-iframe"
              src={previewHtml}
              className="flex-1 w-full border-none mt-1"
              title={t("certificate.staffIdCard.preview.title")}
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex justify-center items-center min-h-[70vh] text-gray-400 text-lg font-medium">
            {t("certificate.staffIdCard.preview.noPreviewAvailable")}
          </div>
        )}
      </Modal>


      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("certificate.staffIdCard.confirm.deleteTitle")}
        message={t("certificate.staffIdCard.confirm.deleteMessage")}
        confirmLabel={t("certificate.staffIdCard.confirm.confirmLabel")}
        cancelLabel={t("certificate.staffIdCard.confirm.cancelLabel")}
        type="delete"
      />
    </Stack>
  );
}
