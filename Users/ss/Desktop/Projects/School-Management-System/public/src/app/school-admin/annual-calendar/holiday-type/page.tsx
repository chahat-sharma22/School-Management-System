"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";
import { 
  createHolidayType, 
  fetchHolidayTypesPaginated, 
  updateHolidayType, 
  deleteHolidayType,
  type HolidayType
} from "@/lib/api/annual-calendar/holiday-type";
import { MdOutlineHolidayVillage, MdHolidayVillage  } from "react-icons/md";
import { useTranslation } from "react-i18next"; 
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
interface HolidayTypeRow extends HolidayType {
  [key: string]: unknown;
}

// Validation schema
const holidayTypeSchema = yup.object({
  holidayTypeName: yup.string().required("The Holiday Type Name field is required."),
});

type HolidayTypeFormData = yup.InferType<typeof holidayTypeSchema>;

export default function HolidayTypePage() {
   const { t } = useTranslation();
  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
    clearErrors,
  } = useForm<HolidayTypeFormData>({
    resolver: yupResolver(holidayTypeSchema),
    defaultValues: {
      holidayTypeName: "",
    },
  });

  const [allHolidayTypes, setAllHolidayTypes] = useState<HolidayTypeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editingHolidayType, setEditingHolidayType] = useState<HolidayTypeRow | null>(null);
  
  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [holidayTypeToDelete, setHolidayTypeToDelete] = useState<HolidayTypeRow | null>(null);
  const actions = getModuleActions("Annual Calendar", "Holiday Type");
  
  // Save confirmation modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingHolidayTypeData, setPendingHolidayTypeData] = useState<{
    name: string;
  } | null>(null);

  const fetchHolidayTypesData = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchHolidayTypesPaginated(currentPage, pageSize, search);
      if (response?.data) {
        setAllHolidayTypes(response.data);
        setTotalItems(response.total || 0);
        setTotalPages(response.totalPages || 0);
      } else {
        setAllHolidayTypes([]);
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch holiday types');
      // Set empty array on error
      setAllHolidayTypes([]);
      setTotalItems(0);
      setTotalPages(0);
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
      filters.push([
        "AND",
        [
          ["tenant", "=", Number(tenantId)],
          [
            "OR",
            ["title", "ilike", `%${search}%`],
            ["description", "ilike", `%${search}%`],
            ["share_type", "ilike", `%${search}%`]
          ]
        ]
      ]);
    }
    return filters;
  }

  // Fetch holiday types on mount and when search or pagination changes
  useEffect(() => {
    fetchHolidayTypesData();
  }, [search, currentPage, pageSize]);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Handle form submission for both add and edit
  const handleSubmitForm = async (data: HolidayTypeFormData) => {
    const { holidayTypeName } = data;
    
    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingHolidayTypeData({
        name: holidayTypeName,
      });
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new holiday type
      await performSave(holidayTypeName);
    }
  };

  const performSave = async (name: string) => {
    try {
      if (isEditing && editingHolidayType) {
        // Update existing holiday type using API
        await updateHolidayType(editingHolidayType.id, {
          name,
        });
        
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("Calendar.holidayType.Holiday type updated successfully!")}
            subText={name}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        // Create new holiday type using API
        await createHolidayType({
          name,
        });
        
        toast.custom((tItem) => (
          <Toast
            type="info"
            message={t("Calendar.holidayType.Holiday type added successfully!")}
            subText={name}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
      
      // Reset to first page and refresh data
      setCurrentPage(1);
      await fetchHolidayTypesData();
      handleCancelEdit();
    } catch (err: unknown) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={isEditing ? "Failed to update holiday type." : "Failed to create holiday type."}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    }
  };

  const confirmSave = async () => {
    if (pendingHolidayTypeData) {
      await performSave(pendingHolidayTypeData.name);
    }
    setSaveModalOpen(false);
    setPendingHolidayTypeData(null);
  };

  const handleEdit = (holidayType: HolidayTypeRow) => {
    setIsEditing(true);
    setEditingHolidayType(holidayType);
    setValue('holidayTypeName', holidayType.name);
    clearErrors();
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingHolidayType(null);
    reset();
    clearErrors();
  };

  const openDeleteModal = (holidayType: HolidayTypeRow) => {
    setHolidayTypeToDelete(holidayType);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!holidayTypeToDelete) return;
    setLoading(true);
    try {
      // Delete holiday type using API
      await deleteHolidayType(holidayTypeToDelete.id);
      
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Calendar.holidayType.Holiday type deleted successfully!")}
          subText={holidayTypeToDelete.name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      
      // Check if we need to go to previous page after deletion
      if (allHolidayTypes.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        // Refresh the data after delete
        await fetchHolidayTypesData();
      }
    } catch {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("Calendar.holidayType.Failed to delete holiday type. Please try again.")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setHolidayTypeToDelete(null);
    }
  };

  // Check if there are changes in the form
  const hasChanges = watch("holidayTypeName") !== (editingHolidayType?.name || "");

  const columns: Column<HolidayTypeRow>[] = [
    {
      header: t("Calendar.holidayType.Holiday Type Name"),
      accessor: "name",
      cell: (_: unknown, row: HolidayTypeRow) => (
        <div className="text-gray-600">{row.name || "N/A"}</div>
      ),
    },
    {
      header: t("Calendar.holidayType.Actions"),
      accessor: "actions",
      cell: (_: unknown, row: HolidayTypeRow) => {
        return (
          <div className="flex items-center gap-4">
            {actions?.includes("EDIT") && <button
              type="button"
              title="Edit"
              className="cursor-pointer"
              onClick={() => handleEdit(row)}
              disabled={loading}
            >
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>}
            {actions?.includes("DELETE") && <button
              type="button"
              title="Delete"
              className="cursor-pointer"
              onClick={() => openDeleteModal(row)}
              disabled={loading}
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>}
          </div>
        );
      },
    },
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <MdOutlineHolidayVillage size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("Calendar.holidayType.Edit Holiday Type") : t("Calendar.holidayType.Add Holiday Type")}
            </h2>
            <div className="text-[12.5px]  font-heading font-normal tracking-wide text-gray-400 mt-1">
              {isEditing
            ? t("Calendar.holidayType.Editing holiday type", {name:watch("holidayTypeName") ||editingHolidayType?.name ||"" })
            : t(
                "Calendar.holidayType.Add holiday type criterion under your Institution"
              )}
            </div>
          </div>
        </div>
        <form
          onSubmit={handleSubmit(handleSubmitForm)}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 justify-evenly items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField
              label={t("Calendar.holidayType.Holiday Type Name")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("Calendar.holidayType.Enter holiday type name")}
                maxLength={50}
                {...register("holidayTypeName")}
                className="flex-1"
              />
              {errors.holidayTypeName && <p className="text-red-500 text-xs">{errors.holidayTypeName.message}</p>}
            </FormField>
            <div className="pt-6 flex gap-2">
              {isEditing ? (
                <>
                  <button
                    type="submit"
                    disabled={!hasChanges || isSubmitting}
                    className={`px-6 py-1.5 rounded ${
                      hasChanges && !isSubmitting
                        ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80"
                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                    }`}
                  >
                    {isSubmitting ? t("Calendar.holidayType.Saving...") : t("Calendar.holidayType.Save")}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isSubmitting}
                    className="px-6 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {t("Calendar.holidayType.Cancel")}
                  </button>
                </>
              ) : (actions?.includes("ADD") && 
                <button
                  type="submit"
                  className="bg-[#4E99AD] text-white px-6 py-1.5 rounded"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t("Calendar.holidayType.Adding...") : t("Calendar.holidayType.Add")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>
      
  {/* Table Section */}
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    {/* Header */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
          <MdHolidayVillage size={24} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{t("Calendar.holidayType.Holiday Type")}</h2>
          <p className="text-[12.5px] text-gray-400">
            {t("Calendar.holidayType.View the list of holiday types")}
          </p>
        </div>
      </div>

      {/* Search + Export */}
      <div className="flex items-center gap-3 mt-3 md:mt-0">
        <Input
          placeholder={t("Calendar.holidayType.Search holiday types...")}
          value={search}
          onChange={handleSearchChange}
          className="w-64 h-10   placeholder:text-gray-400/60 placeholder:font-normal"
        />
        <ExportMenu
              model="school.holiday.type"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={[
                "name"
              ]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(search)}

              disabled={loading || totalItems === 0}
            />
      </div>
    </div>

    {/* Table */}
    <div className="table-print-container">
    <div ref={tableRef}>
      <CommonTable<HolidayTypeRow>
        columns={columns}
        data={allHolidayTypes}
        loading={loading}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
      </div>
    </div>
  </div>

      
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("Calendar.holidayType.Delete Holiday Type?")}
        message={`Are you sure you want to delete holiday type '${holidayTypeToDelete?.name}'? This action cannot be undone.`}
        confirmLabel={t("Calendar.holidayType.Delete")}
        cancelLabel={t("Calendar.holidayType.Cancel")}
      />
      
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title="Save Changes?"
        message={`Are you sure you want to save the changes to "${pendingHolidayTypeData?.name}"?`}
        confirmLabel={t("Calendar.holidayType.Yes, save it")}
        cancelLabel={t("Calendar.holidayType.Cancel")}
      />
    </Stack>
  );
}