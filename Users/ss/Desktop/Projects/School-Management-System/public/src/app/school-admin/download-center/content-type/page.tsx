"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  createContentType,
  listContentTypes,
  updateContentType,
  deleteContentType
} from "@/lib/api/download-center/content-type";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { BsDatabaseDown, BsDatabaseUp } from "react-icons/bs";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import ExportMenu from "@/components/ui/ExportMenu";
import * as yup from "yup";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

const schema = yup.object().shape({
  name: yup.string().required("Name is required"),
  description: yup.string().optional().default("")
});

type FormData = {
  name: string;
  description: string;
};

type ContentType = {
  id: number;
  name: string;
  description: string;
  active: boolean;
};

export default function ContentTypePage() {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    getValues,
    watch
  } = useForm<FormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      name: "",
      description: ""
    }
  });

  const watchedName = watch("name");
  const watchedDescription = watch("description");

  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [originalName, setOriginalName] = useState("");
  const [originalDescription, setOriginalDescription] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState<ContentType | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const tableRef = useRef<HTMLDivElement>(null);
  const [allContentTypesForSearch, setAllContentTypesForSearch] = useState<ContentType[]>([]);

  const buildExportFilters = (searchTerm = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (searchTerm) {
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          ["OR", ["name", "ilike", `%${searchTerm}%`], ["description", "ilike", `%${searchTerm}%`]]
        ]
      ]);
    }

    return filters;
  };

  const fetchContentTypes = async (page = 1, size = 10, searchTerm = ""): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      if (searchTerm.trim()) {
        const res = await listContentTypes({ offset: 0, limit: 1000 });
        let records: ContentType[] = [];

        if (res && res.result && Array.isArray(res.result)) {
          records = res.result;
        }

        const filteredRecords = records.filter(
          (item) =>
            item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.description?.toLowerCase().includes(searchTerm.toLowerCase())
        );

        const startIndex = (page - 1) * size;
        const paginatedRecords = filteredRecords.slice(startIndex, startIndex + size);

        setContentTypes(paginatedRecords);
        setTotalItems(filteredRecords.length);
        setAllContentTypesForSearch(filteredRecords);
      } else {
        const res = await listContentTypes({
          offset: (page - 1) * size,
          limit: size
        });

        let records: ContentType[] = [];
        let total = 0;

        if (res && res.result && Array.isArray(res.result)) {
          records = res.result;
          total = res.count || res.result.length;
        }

        setContentTypes(records);
        setTotalItems(total);
        setAllContentTypesForSearch([]);
      }

      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "Failed to fetch content types";
      setError(errorMessage);
      console.error("Error fetching content types:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContentTypes(currentPage, pageSize, search);
  }, [currentPage, pageSize, t]);

  useEffect(() => {
    if (search !== undefined) {
      setCurrentPage(1);
      fetchContentTypes(1, pageSize, search);
    }
  }, [search, pageSize, t]);

  const handleSave = async (data: FormData): Promise<void> => {
    if (isEditMode && editingId) {
      setUpdateModalOpen(true);
    } else {
      await performCreate(data);
    }
  };

  const performCreate = async (data: FormData) => {
    setSaveLoading(true);
    setError(null);
    try {
      await createContentType(data.name, data.description);

      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("contentTypePage.toast.addSuccess")}
          subText={data.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      await fetchContentTypes(currentPage, pageSize, search);
      reset();
    } catch (e: any) {
      const errorMessage = e instanceof Error ? e.message : "Failed to create content type";
      setError(errorMessage);
      toast.custom((tItem) => (
        <Toast type="error" message={t("contentTypePage.toast.addError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setSaveLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!editingId) return;
    setSaveLoading(true);
    setError(null);
    try {
      const { name, description } = getValues();
      await updateContentType(editingId, name, description);

      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("contentTypePage.toast.updateSuccess")}
          subText={name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      setIsEditMode(false);
      setEditingId(null);
      reset();
      setOriginalName("");
      setOriginalDescription("");

      await fetchContentTypes(currentPage, pageSize, search);
    } catch (e: any) {
      const errorMessage = e instanceof Error ? e.message : "Failed to update content type";
      setError(errorMessage);
      toast.custom((tItem) => (
        <Toast type="error" message={t("contentTypePage.toast.updateError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setSaveLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (item: ContentType): void => {
    const description = item.description || "";
    setValue("name", item.name);
    setValue("description", description);
    setOriginalName(item.name);
    setOriginalDescription(description);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = (): void => {
    setIsEditMode(false);
    setEditingId(null);
    reset();
    setOriginalName("");
    setOriginalDescription("");
  };

  const handleDelete = (item: ContentType): void => {
    setDeleteItem(item);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async (): Promise<void> => {
    if (!deleteItem) return;

    setLoading(true);
    setError(null);
    try {
      await deleteContentType(deleteItem.id);

      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("contentTypePage.toast.deleteSuccess")}
          subText={deleteItem.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));

      await fetchContentTypes(currentPage, pageSize, search);
    } catch (e: any) {
      const errorMessage = e instanceof Error ? e.message : "Failed to delete content type";
      setError(errorMessage);
      toast.custom((tItem) => (
        <Toast type="error" message={t("contentTypePage.toast.deleteError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteItem(null);
    }
  };

  const columns = [
    {
      header: t("contentTypePage.table.columns.name"),
      accessor: "name",
      cell: (_: unknown, row: ContentType) => <div className="text-sm capitalize">{row.name}</div>
    },
    {
      header: t("contentTypePage.table.columns.description"),
      accessor: "description",
      cell: (_: unknown, row: ContentType) => <div className="text-sm capitalize">{row.description || "-"}</div>
    },
    {
      header: t("contentTypePage.table.columns.action"),
      accessor: "action",
      cell: (_: unknown, row: ContentType) => {
        return (
          <div className="flex items-center gap-4">
            <button
              type="button"
              title={t("contentTypePage.table.actionTitles.edit")}
              className="cursor-pointer"
              onClick={() => handleEdit(row)}
            >
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
            <button
              type="button"
              title={t("contentTypePage.table.actionTitles.delete")}
              className="cursor-pointer"
              onClick={() => handleDelete(row)}
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          </div>
        );
      }
    }
  ];

  const hasFormChanged = useMemo(() => {
    if (!isEditMode) return false;
    const currentName = watchedName?.trim() || "";
    const currentDescription = watchedDescription?.trim() || "";
    return currentName !== originalName.trim() || currentDescription !== originalDescription.trim();
  }, [isEditMode, watchedName, watchedDescription, originalName, originalDescription]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#4E99AD]/10 text-[#4E99AD] w-14 h-14 flex items-center justify-center">
            <BsDatabaseDown size={30} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditMode ? t("contentTypePage.editTitle") : t("contentTypePage.addTitle")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("contentTypePage.addSubtitle")}
            </div>
          </div>
        </div>
        <form
          onSubmit={handleSubmit(handleSave)}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("contentTypePage.form.nameLabel")} required className="flex-1">
              <Input placeholder={t("contentTypePage.form.namePlaceholder")} {...register("name")} />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
            </FormField>
            <FormField label={t("contentTypePage.form.descriptionLabel")} className="flex-1">
              <Input placeholder={t("contentTypePage.form.descriptionPlaceholder")} {...register("description")} />
            </FormField>
            <div className="pt-6 flex gap-2">
              <button
                type="submit"
                disabled={saveLoading || (isEditMode && !hasFormChanged)}
                className={`px-4 py-1.5 rounded-md ${
                  saveLoading || (isEditMode && !hasFormChanged)
                    ? "bg-gray-100 text-gray-500 cursor-not-allowed"
                    : "bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80"
                }`}
              >
                {saveLoading
                  ? isEditMode
                    ? t("contentTypePage.form.updatingButton")
                    : t("contentTypePage.form.savingButton")
                  : isEditMode
                    ? t("contentTypePage.form.updateButton")
                    : t("contentTypePage.form.saveButton")}
              </button>
              {isEditMode && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="bg-gray-400 text-white px-4 py-1.5 rounded-md hover:bg-gray-600"
                >
                  {t("contentTypePage.form.cancelButton")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <BsDatabaseUp size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{t("contentTypePage.table.title")}</h2>
              <p className="text-[12.5px] text-gray-400">{t("contentTypePage.table.subtitle")}</p>
            </div>
          </div>

          {/* Search + Export */}
          <div className="flex items-center gap-3 mt-3 md:mt-0">
            <Input
              placeholder="Search through content types..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
            />
            <ExportMenu
              model="school.content.type"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={["name", "description"]}
              fileName="content_type"
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}
              disabled={loading || totalItems === 0}
            />
          </div>
        </div>

        <div ref={tableRef} className="table-print-container">
          <CommonTable
            columns={columns}
            data={contentTypes}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>

      {error && (
        <div className="text-center text-red-500 bg-red-50 p-4 rounded-md">
          {t("contentTypePage.error", { message: error })}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("contentTypePage.modal.delete.title")}
        message={t("contentTypePage.modal.delete.message", { name: deleteItem?.name || "" })}
        confirmLabel={t("contentTypePage.modal.delete.confirm")}
        cancelLabel={t("contentTypePage.modal.delete.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("contentTypePage.modal.update.title")}
        message={t("contentTypePage.modal.update.message")}
        confirmLabel={t("contentTypePage.modal.update.confirm")}
        cancelLabel={t("contentTypePage.modal.update.cancel")}
        type="save"
      />
    </Stack>
  );
}
