"use client";

import React, { useEffect, useState, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { BiCategoryAlt, BiSolidCategoryAlt } from "react-icons/bi";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import {
  listStudentCategories,
  createStudentCategory,
  updateStudentCategory,
  deleteStudentCategory,
} from "@/lib/api/student-info/student-category";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";


export default function StudentCategoryPage() {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Student Information", "Student Categories")

  const [categories, setCategories] = useState<
    { id: number; name: string; description: string; serial: number }[]
  >([]);
  const [search, setSearch] = useState("");
  // IMPORTANT: filteredCategories should reflect the currently displayed page,
  // not all categories if you're fetching paginated data.
  // We'll update this to be directly from the `categories` state, which holds the current page's data.
  const [filteredCategories, setFilteredCategories] = useState(categories);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const fetchCategories = async (page = currentPage, size = pageSize) => {
    setLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * size;
      const limit = size;
  
      const res = await listStudentCategories([], offset, limit);
  
      const records = res?.result || [];
      const total = res?.count || 0;
  
      setCategories(records);
      setFilteredCategories(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e: any) {
      setError(e instanceof Error ? e.message : "Failed to fetch categories");
    } finally {
      setLoading(false);
    }
  };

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
            ["tenant", "=", Number(tenantId)],
            [
              "OR",
              ["name", "ilike", `%${search}%`],
              ["description", "ilike", `%${search}%`]
            ]
          ]
        ]
      );
    }
    return filters;
  };
  

  // FIX: Added currentPage and pageSize to the dependency array
  useEffect(() => {
    fetchCategories(currentPage, pageSize);
  }, [currentPage, pageSize]); // <-- Added dependencies here

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    if (!searchValue.trim()) {
      // If search is cleared, show all categories for the current page
      setFilteredCategories(categories);
    } else {
      setFilteredCategories(
        categories.filter(
          (item) =>
            item.name?.toLowerCase().includes(searchValue.toLowerCase()) ||
            item.description
              ?.toLowerCase()
              .includes(searchValue.toLowerCase())
        )
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() === "") return;
    if (isEditMode && editingId) {
      setUpdateModalOpen(true);
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      await createStudentCategory(name, description);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("studentInformation.studentcategories.Student category added!")}
          subText={name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setName("");
      setDescription("");
      // After creating, fetch categories for the current page to refresh the list
      await fetchCategories(currentPage, pageSize);
    } catch (e: any) {
      const isDuplicate =
        e?.response?.status === 400 ||
        (e?.message && e.message.toLowerCase().includes("duplicate"));
      if (isDuplicate) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentcategories.Values already exist")}
            subText={t("studentInformation.studentcategories.values already exist")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        setError(e instanceof Error ? e.message : "Failed to create category");
        // toast.custom((t) => (
        //   <Toast
        //     type="error"
        //     message="Failed to add student category."
        //     onClose={() => toast.dismiss(t.id)}
        //   />
        // ));
      }
    } finally {
      setLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!editingId) return;
    setLoading(true);
    setError(null);
    try {
      await updateStudentCategory(editingId, { name, description });
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("studentInformation.studentcategories.Student category updated!")}
          subText={name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setIsEditMode(false);
      setEditingId(null);
      setName("");
      setDescription("");
      // After updating, fetch categories for the current page to refresh the list
      await fetchCategories(currentPage, pageSize);
    } catch (e: any) {
      const isDuplicate =
        e?.response?.status === 400 ||
        (e?.message && e.message.toLowerCase().includes("duplicate"));
      if (isDuplicate) {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentcategories.Values already exist")}
            subText={t("studentInformation.studentcategories.values already exist")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        setError(e instanceof Error ? e.message : "Failed to update category");
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentcategories.Failed to update student category.")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } finally {
      setLoading(false);
      setUpdateModalOpen(false);
    }
  };

  const handleEdit = (idx: number) => {
    // When editing, make sure to get the item from the *filteredCategories* if a search is active,
    // or from `categories` if no search. For pagination, `filteredCategories` will be the one rendered.
    const item = filteredCategories[idx]; // Use filteredCategories here
    setName(item.name);
    setDescription(item.description);
    setIsEditMode(true);
    setEditingId(item.id);
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setEditingId(null);
    setName("");
    setDescription("");
  };

  const handleDelete = (idx: number) => {
    setDeleteIndex(idx);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    setLoading(true);
    setError(null);
    try {
      const id = filteredCategories[deleteIndex].id; // Use filteredCategories here
      await deleteStudentCategory(id);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentcategories.Student category deleted!")}
          subText={filteredCategories[deleteIndex].name} // Use filteredCategories here
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // After deleting, fetch categories for the current page to refresh the list
      await fetchCategories(currentPage, pageSize);
    } catch (e: any) {
      setError(e instanceof Error ? e.message : "Failed to delete category");
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to delete student category."
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteIndex(null);
    }
  };

  const columns = [
    {
      header: t("studentInformation.studentcategories.Name"),
      accessor: "name",
      cell: (_: unknown, row: typeof categories[0]) => row.name,
    },
    {
      header: t("studentInformation.studentcategories.Categories"),
      accessor: "description",
      cell: (_: unknown, row: typeof categories[0]) => row.description,
    },
    {
      header: t("studentInformation.studentcategories.Action"),
      accessor: "action",
      cell: (_: unknown, row: typeof categories[0]) => {
        // Find the index in filteredCategories for accurate editing/deleting
        const idx = filteredCategories.findIndex((c) => c.id === row.id);
        return (
          <div className="flex items-center gap-4">
            {actions?.includes("EDIT") && (
              <button type="button" title={t("studentInformation.studentcategories.Edit")} onClick={() => handleEdit(idx)}>
              <RiEdit2Fill
                size={22}
                className="text-gray-400 hover:text-lime-600"
              />
            </button>
          )}
            {actions?.includes("DELETE") && (
              <button
              type="button"
              title={t("studentInformation.studentcategories.Delete")}
              onClick={() => handleDelete(idx)}
              disabled={loading}
            >
              <RiDeleteBin5Fill
                size={22}
                className="text-gray-400 hover:text-red-700"
              />
            </button>
          )}
          </div>
        );
      },
    },
  ];

  return (
  <Stack gap={6}>
    {(actions?.includes("EDIT") || actions?.includes("ADD")) && (
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex items-center p-4">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
          <BiCategoryAlt size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium text-gray-800">
            {isEditMode
              ? t("studentInformation.studentcategories.Edit Student Category")
              : t("studentInformation.studentcategories.Create Student Category")}
          </h2>
          <div className="text-sm text-gray-400 mt-1.5">
            {t("studentInformation.studentcategories.Sort student according to category")}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="p-4 flex flex-col gap-4 items-center"
      >
        <Flex gap={4} className="w-full items-end">
          <FormField
            label={t("studentInformation.studentcategories.Name")}
            className="flex-1"
          >
            <Input
              placeholder={t("studentInformation.studentcategories.Enter student category")}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>

          <FormField
            label={t("studentInformation.studentcategories.Description")}
            className="flex-1"
          >
            <Input
              placeholder={t("studentInformation.studentcategories.Enter description")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="pt-5 flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded-md ${
                loading ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isEditMode
                ? loading
                  ? t("studentInformation.studentcategories.Updating...")
                  : t("studentInformation.studentcategories.Update")
                : loading
                ? (t("studentInformation.studentcategories.Saving..."))
                : t("studentInformation.studentcategories.Save")}
            </button>

            {isEditMode && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="bg-gray-500 text-white px-4 py-1.5 rounded-md"
              >
                {t("studentInformation.studentcategories.Cancel")}
              </button>
            )}
          </div>
        </Flex>
      </form>
    </section>
  )}

{filteredCategories && (
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    {/* Header Section */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      {/* Left: Title & Subtitle */}
      <div className="flex items-center gap-3">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
          <BiSolidCategoryAlt size={24} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t("studentInformation.studentcategories.Student Category List")}
          </h2>
          <p className="text-[12.5px] text-gray-400">
            {t("studentInformation.studentcategories.View and manage student categories")}
          </p>
        </div>
      </div>

      {/* Right: Search + Export */}
      <div className="flex items-center gap-3 mt-3 md:mt-0">
        <Input
          placeholder={t(
            "studentInformation.studentcategories.Search by category name or description"
          )}
          value={search}
          onChange={handleSearchChange}
          className="w-64 h-10 placeholder:text-gray-400/60 placeholder:font-normal"
        />

        <ExportMenu
          model="school.student_category"
          userId={Number(localStorage.getItem("userId")) || 1}
          fields={["name", "description"]}
          options={["csv", "excel", "pdf", "print"]}
          tableRef={tableRef}
          filters={buildExportFilters(search)}
          disabled={loading || totalItems === 0}
        />
      </div>
    </div>

    {/* Table Section */}
    <div ref={tableRef} className="table-print-container">
      {actions?.includes("VIEW") && (
        <CommonTable
        columns={columns}
        data={filteredCategories}
        loading={loading}
        subTitle={t("studentInformation.studentcategories.Student Category List")}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={(page) => setCurrentPage(page)}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setCurrentPage(1);
        }}
      />
      )}
    </div>

    {/* Loading & Error Messages */}
    {loading && (
      <div className="text-center text-gray-500 mt-4">
        {t("studentInformation.studentcategories.Loading...")}
      </div>
    )}
    {error && (
      <div className="text-center text-red-500 mt-4">
        {t("studentInformation.studentcategories.Error")}
      </div>
    )}
  </div>
)}


    <ConfirmModal
      isOpen={deleteModalOpen}
      onClose={() => setDeleteModalOpen(false)}
      onConfirm={confirmDelete}
      title={t("studentInformation.studentcategories.Are you sure?")}
      message={t("studentInformation.studentcategories.This action will delete the student category. You won't be able to revert this!")}
      confirmLabel={t("studentInformation.studentcategories.Yes, delete it")}
      cancelLabel={t("studentInformation.studentcategories.Cancel")}
      type="delete"
    />

    <ConfirmModal
      isOpen={updateModalOpen}
      onClose={() => setUpdateModalOpen(false)}
      onConfirm={confirmUpdate}
      title={t("studentInformation.studentcategories.Are you sure?")}
      message={t("studentInformation.studentcategories.This action will update the student category. Do you want to proceed?")}
      confirmLabel={t("studentInformation.studentcategories.Yes, update it")}
      cancelLabel={t("studentInformation.studentcategories.Cancel")}
      type="save"
    />
  </Stack>
);
}
