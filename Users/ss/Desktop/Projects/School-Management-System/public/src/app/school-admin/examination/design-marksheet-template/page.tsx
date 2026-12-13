"use client";

import React, { useEffect, useState, useRef } from "react";
import { MdCardMembership } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiListView } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from '@/components/ui/Toast';
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { 
  fetchMarksheetTemplates, 
  fetchMarksheetTemplatesCount, 
  updateMarksheetTemplate,
  deleteMarksheetTemplate,
  fetchMarksheetTemplatePreviewHTML,
  type MarksheetTemplate 
} from "@/lib/api/examination/marksheet-template";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getCurrentTenantId } from "@/lib/utils";

export default function AdmitCardListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [admitCards, setAdmitCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [admitCardToDelete, setAdmitCardToDelete] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [updatingActive, setUpdatingActive] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadAdmitCards();
  }, [currentPage, pageSize, search]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (search) {
      filters.push(
        [
          "AND",
          [
            [
              "OR",
              ["name", "ilike", `%${search}%`],
              ["background_image_filename", "ilike", `%${search}%`],
            ]
          ]
        ]
      );
    }

    return filters;
  };


  const loadAdmitCards = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;
      const filters = search
        ? [
            [
              "OR",
              ["name", "ilike", `%${search}%`],
              ["background_image_filename", "ilike", `%${search}%`],
            ],
          ]
        : [];

      const [dataRes, countRes] = await Promise.all([
        fetchMarksheetTemplates(offset, pageSize, filters),
        fetchMarksheetTemplatesCount(filters),
      ]);

      let records: any[] = [];
      let total = 0;

      // Handle records response
      if (Array.isArray(dataRes)) {
        records = dataRes;
      } else if (dataRes?.result && Array.isArray(dataRes.result)) {
        records = dataRes.result;
      }

      // Handle count response
      if (typeof countRes === "number") {
        total = countRes;
      } else if (countRes?.result) {
        total = countRes.result;
      }

      setAdmitCards(records);
      setTotalItems(total);
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleActiveChange = async (id: number, isActive: boolean) => {
    setUpdatingActive(id);
    try {
      await updateMarksheetTemplate({ id, is_active: isActive });
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("examination.designMarksheet.toast.statusUpdated")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      await loadAdmitCards();
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.statusUpdateFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setUpdatingActive(null);
    }
  };

  const deleteAdmitCard = async (id: number) => {
    setLoading(true);
    try {
      await deleteMarksheetTemplate(id);
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: t("examination.designMarksheet.table.certificateName"),
      accessor: "certificate_name",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>,
    },
    {
      header: t("examination.designMarksheet.table.backgroundImage"),
      accessor: "background_image",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => (
        <div className="text-sm">
          {row.background_image_url ? (
            <div className="flex items-center gap-2">
              <img 
                src={row.background_image_url} 
                alt="Background" 
                className="w-12 h-12 object-cover rounded border"
              />
              {row.background_image_filename && (
                <span className="text-xs text-gray-500 max-w-20 truncate">
                  {/* {row.background_image_filename} */}
                </span>
              )}
            </div>
          ) : (
            "--"
          )}
        </div>
      ),
    },
    {
      header: t("examination.designMarksheet.table.action"),
      accessor: "action",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-2">
          <button
            title={t("examination.designMarksheet.table.view")}
            onClick={() => handlePreview(row.id)}
            className="cursor-pointer"
          >
            <RiListView size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>
          <button
            title={t("examination.designMarksheet.table.edit")}
            onClick={() => router.push(`design-marksheet-template/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button
            title={t("examination.designMarksheet.table.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700" />
          </button>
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
    setAdmitCardToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const handlePreview = async (id: number) => {
    setPreviewLoading(true);
    setPreviewHtml("");
    setPreviewOpen(true);
    try {
      const html = await fetchMarksheetTemplatePreviewHTML(id);
      setPreviewHtml(html);
    } catch (err: any) {
      setPreviewOpen(false);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.renderFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setPreviewLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!admitCardToDelete) return;
    setLoading(true);
    try {
      await deleteAdmitCard(admitCardToDelete.id);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.deleted")}
          subText={admitCardToDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      await loadAdmitCards();
      setAdmitCardToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={4}>
      <section className="mx-auto rounded-sm bg-white shadow p-0 w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdCardMembership size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.designMarksheet.list.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.designMarksheet.list.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("examination.designMarksheet.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            <Button
              text={t("examination.designMarksheet.list.addButton")}
              onClick={() => router.push("design-marksheet-template/add")}
              className="mb-2 h-10 px-6 bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white"
            />
          </div>
          <div className="flex justify-end -ml-2 mb-2">
              <ExportMenu
                model="school.marksheet.template"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={[
                  "name",
                  "is_active"
                ]}
                filters={buildExportFilters()}
                disabled={ loading || totalItems === 0 }
                fileName="marksheet_template"
                options={['csv', 'excel', 'pdf', 'print']}
                tableRef={tableRef}
              />
            </div>
        </Flex>

        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("examination.designMarksheet.list.loading")}
            </div>
          ) : admitCards.length > 0 ? (
            <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={admitCards}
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
              {t("examination.designMarksheet.list.noTemplatesFound")}
            </div>
          )}
        </div>
      </section>

        <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} size="full">
          {previewLoading ? (
            <div className="relative min-h-[70vh]">
              <div className="absolute inset-0 z-[1020] flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-[#4E99AD] border-t-transparent rounded-full animate-spin" />
              </div>
            </div>
          ) : (
            <div className="p-0" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          )}
        </Modal>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.designMarksheet.confirm.deleteTitle")}
        message={t("examination.designMarksheet.confirm.deleteMessage")}
        confirmLabel={t("examination.designMarksheet.confirm.confirmLabel")}
        cancelLabel={t("examination.designMarksheet.confirm.cancelLabel")}
        type="delete"
      />
    </Stack>
  );
}