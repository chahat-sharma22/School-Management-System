"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from 'react-hot-toast';
import Toast from '@/components/ui/Toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { PiExam, PiExamFill  } from "react-icons/pi";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { 
  createMarksDivision, 
  fetchMarksDivisionsPaginated, 
  updateMarksDivision, 
  deleteMarksDivision 
} from "@/lib/api/examination/marks-divisions";
import { useTranslation } from "react-i18next";

interface MarksDivisionRow {
  [key: string]: unknown;
  id: number;
  name: string;
  percent_from: number;
  percent_upto: number;
}

export default function MarksDivisionsPage() {
  const { t } = useTranslation();

  // Validation schema with translations
  const marksDivisionSchema = React.useMemo(() => yup.object({
    divisionName: yup.string().required(t("examination.marksDivisions.form.errors.divisionNameRequired")),
    percentageFrom: yup
      .number()
      .typeError(t("examination.marksDivisions.form.errors.percentageFromRequired"))
      .required(t("examination.marksDivisions.form.errors.percentageFromRequired"))
      .min(0, t("examination.marksDivisions.form.errors.percentageMin"))
      .max(100, t("examination.marksDivisions.form.errors.percentageMax")),
    percentageTo: yup
      .number()
      .typeError(t("examination.marksDivisions.form.errors.percentageToRequired"))
      .required(t("examination.marksDivisions.form.errors.percentageToRequired"))
      .min(0, t("examination.marksDivisions.form.errors.percentageMin"))
      .max(100, t("examination.marksDivisions.form.errors.percentageMax"))
      .test("greater-than-from", t("examination.marksDivisions.form.errors.percentageToGreater"), function(value) {
        const { percentageFrom } = this.parent;
        if (percentageFrom && value) {
          return value > percentageFrom;
        }
        return true;
      }),
  }), [t]);

  type MarksDivisionFormData = yup.InferType<typeof marksDivisionSchema>;

  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
    clearErrors,
  } = useForm<MarksDivisionFormData>({
    resolver: yupResolver(marksDivisionSchema),
    defaultValues: {
      divisionName: "",
      percentageFrom: undefined,
      percentageTo: undefined,
    },
  });

  const [allMarksDivisions, setAllMarksDivisions] = useState<MarksDivisionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editingDivision, setEditingDivision] = useState<MarksDivisionRow | null>(null);
  
  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [divisionToDelete, setDivisionToDelete] = useState<MarksDivisionRow | null>(null);
  
  // Save confirmation modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingDivisionData, setPendingDivisionData] = useState<{
    name: string;
    percentageFrom: string;
    percentageTo: string;
  } | null>(null);



  const fetchMarksDivisionsData = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchMarksDivisionsPaginated(currentPage, pageSize, search);
      if (response?.data) {
        setAllMarksDivisions(response.data);
        setTotalItems(response.total || 0);
        setTotalPages(response.totalPages || 0);
      } else {
        setAllMarksDivisions([]);
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("examination.marksDivisions.toast.fetchFailed"));
      // Set empty array on error
      setAllMarksDivisions([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  // Fetch marks divisions on mount and when search or pagination changes
  useEffect(() => {
    fetchMarksDivisionsData();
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
  const handleSubmitForm = async (data: MarksDivisionFormData) => {
    const { divisionName, percentageFrom, percentageTo } = data;
    
    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingDivisionData({
        name: divisionName,
        percentageFrom: percentageFrom.toString(),
        percentageTo: percentageTo.toString(),
      });
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new division
      await performSave(divisionName, percentageFrom.toString(), percentageTo.toString());
    }
  };

  const performSave = async (name: string, percentageFrom: string, percentageTo: string) => {
    try {
      if (isEditing && editingDivision) {
        // Update existing division using API
        await updateMarksDivision({
          id: editingDivision.id,
          name,
          percent_from: parseFloat(percentageFrom),
          percent_upto: parseFloat(percentageTo),
        });
        
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.marksDivisions.toast.updateSuccess")}
            subText={name}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        // Create new division using API
        await createMarksDivision({
          name,
          percent_from: parseFloat(percentageFrom),
          percent_upto: parseFloat(percentageTo),
        });
        
        toast.custom((toastId) => (
          <Toast
            type="info"
            message={t("examination.marksDivisions.toast.createSuccess")}
            subText={name}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
      
      // Reset to first page and refresh data
      setCurrentPage(1);
      await fetchMarksDivisionsData();
      handleCancelEdit();
    } catch (err: unknown) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message={isEditing ? "Failed to update marks division." : "Failed to create marks division."}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    }
  };

  const confirmSave = async () => {
    if (pendingDivisionData) {
      await performSave(pendingDivisionData.name, pendingDivisionData.percentageFrom, pendingDivisionData.percentageTo);
    }
    setSaveModalOpen(false);
    setPendingDivisionData(null);
  };

  const handleEdit = (division: MarksDivisionRow) => {
    setIsEditing(true);
    setEditingDivision(division);
    
    // Handle Tryton Decimal objects for percentage values
    const percentFrom = division.percent_from;
    const percentTo = division.percent_upto;
    
    let percentFromValue: number;
    let percentToValue: number;
    
    if (percentFrom && typeof percentFrom === 'object' && 'decimal' in percentFrom) {
      percentFromValue = parseFloat((percentFrom as any).decimal);
    } else {
      percentFromValue = typeof percentFrom === 'number' ? percentFrom : parseFloat(String(percentFrom || 0));
    }
    
    if (percentTo && typeof percentTo === 'object' && 'decimal' in percentTo) {
      percentToValue = parseFloat((percentTo as any).decimal);
    } else {
      percentToValue = typeof percentTo === 'number' ? percentTo : parseFloat(String(percentTo || 0));
    }
    
    setValue('divisionName', division.name);
    setValue('percentageFrom', percentFromValue);
    setValue('percentageTo', percentToValue);
    clearErrors();
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingDivision(null);
    reset();
    clearErrors();
  };

  const openDeleteModal = (division: MarksDivisionRow) => {
    setDivisionToDelete(division);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!divisionToDelete) return;
    setLoading(true);
    try {
      // Delete division using API
      await deleteMarksDivision(divisionToDelete.id);
      
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.toast.deleteSuccess")}
          subText={divisionToDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      
      // Check if we need to go to previous page after deletion
      if (allMarksDivisions.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        // Refresh the data after delete
        await fetchMarksDivisionsData();
      }
    } catch {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksDivisions.toast.deleteFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDivisionToDelete(null);
    }
  };

  // Check if there are changes in the form
  const hasChanges = 
    watch("divisionName") !== (editingDivision?.name || "") ||
    watch("percentageFrom") !== (editingDivision?.percent_from || 0) ||
    watch("percentageTo") !== (editingDivision?.percent_upto || 0);

  const columns: Column<MarksDivisionRow>[] = [
    {
      header: t("examination.marksDivisions.table.divisionName"),
      accessor: "name",
      cell: (_: unknown, row: MarksDivisionRow) => (
        <div className="text-gray-600">{row.name || t("examination.marksDivisions.table.na")}</div>
      ),
    },
    {
      header: t("examination.marksDivisions.table.percentageFrom"),
      accessor: "percent_from",
      cell: (_: unknown, row: MarksDivisionRow) => {
        const value = row.percent_from;
        if (value && typeof value === 'object' && 'decimal' in value) {
          // Handle Tryton Decimal object
          return `${(value as any).decimal}%`;
        }
        if (typeof value === 'number') {
          return `${value}%`;
        }
        if (typeof value === 'string') {
          return `${value}%`;
        }
        return t("examination.marksDivisions.table.na");
      },
    },
    {
      header: t("examination.marksDivisions.table.percentageUpto"),
      accessor: "percent_upto",
      cell: (_: unknown, row: MarksDivisionRow) => {
        const value = row.percent_upto;
        if (value && typeof value === 'object' && 'decimal' in value) {
          // Handle Tryton Decimal object
          return `${(value as any).decimal}%`;
        }
        if (typeof value === 'number') {
          return `${value}%`;
        }
        if (typeof value === 'string') {
          return `${value}%`;
        }
        return t("examination.marksDivisions.table.na");
      },
    },
    {
      header: t("examination.marksDivisions.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: MarksDivisionRow) => {
        return (
          <div className="flex items-center gap-4">
            <button
              type="button"
              title={t("examination.marksDivisions.table.edit")}
              className="cursor-pointer"
              onClick={() => handleEdit(row)}
              disabled={loading}
            >
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
            <button
              type="button"
              title={t("examination.marksDivisions.table.delete")}
              className="cursor-pointer"
              onClick={() => openDeleteModal(row)}
              disabled={loading}
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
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
            <PiExam size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("examination.marksDivisions.form.editTitle") : t("examination.marksDivisions.form.addTitle")}
            </h2>
            <div className="text-[12.5px]  font-heading font-normal tracking-wide text-gray-400 mt-1">
              {isEditing 
                ? t("examination.marksDivisions.form.editingSubtitle", { name: watch("divisionName") || editingDivision?.name || "" })
                : t("examination.marksDivisions.form.addSubtitle")
              }
            </div>
          </div>
        </div>
        <form
          onSubmit={handleSubmit(handleSubmitForm)}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 justify-evenly items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField
              label={t("examination.marksDivisions.form.divisionName")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("examination.marksDivisions.form.divisionNamePlaceholder")}
                maxLength={50}
                {...register("divisionName")}
                className="flex-1"
              />
              {errors.divisionName && <p className="text-red-500 text-xs">{errors.divisionName.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksDivisions.form.percentFrom")}
              required
              className="flex-1"
            >
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksDivisions.form.percentFromPlaceholder")}
                {...register("percentageFrom", { valueAsNumber: true })}
              />
              {errors.percentageFrom && <p className="text-red-500 text-xs mt-1">{errors.percentageFrom.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksDivisions.form.percentUpto")}
              required
              className="flex-1"
            >
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksDivisions.form.percentUptoPlaceholder")}
                {...register("percentageTo", { valueAsNumber: true })}
              />
              {errors.percentageTo && <p className="text-red-500 text-xs mt-1">{errors.percentageTo.message}</p>}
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
                    {isSubmitting ? t("examination.marksDivisions.form.buttons.saving") : t("examination.marksDivisions.form.buttons.save")}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={isSubmitting}
                    className="px-6 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {t("examination.marksDivisions.form.buttons.cancel")}
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="bg-[#4E99AD] text-white px-6 py-1.5 rounded"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t("examination.marksDivisions.form.buttons.adding") : t("examination.marksDivisions.form.buttons.add")}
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
        <PiExamFill size={24} />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-gray-900">{t("examination.marksDivisions.list.title")}</h2>
        <p className="text-[12.5px] text-gray-400">
          {t("examination.marksDivisions.list.subtitle")}
        </p>
      </div>
    </div>

    {/* Search Only */}
    <div className="flex items-center gap-3 mt-3 md:mt-0">
      <Input
        placeholder={t("examination.marksDivisions.searchPlaceholder")}
        value={search}
        onChange={handleSearchChange}
        className="w-64 h-10   placeholder:text-gray-400/60 placeholder:font-normal"
      />
    </div>
  </div>

  {/* Table */}
  <div className="table-print-container">
    <CommonTable<MarksDivisionRow>
      columns={columns}
      data={allMarksDivisions}
      loading={loading}
      currentPage={currentPage}
      pageSize={pageSize}
      totalItems={totalItems}
      onPageChange={handlePageChange}
      onPageSizeChange={handlePageSizeChange}
    />
  </div>
</div>

      
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.marksDivisions.confirm.deleteTitle")}
        message={t("examination.marksDivisions.confirm.deleteMessage", { name: divisionToDelete?.name || "" })}
        confirmLabel={t("examination.marksDivisions.confirm.deleteLabel")}
        cancelLabel={t("examination.marksDivisions.confirm.cancelLabel")}
      />
      
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("examination.marksDivisions.confirm.saveTitle")}
        message={t("examination.marksDivisions.confirm.saveMessage", { name: pendingDivisionData?.name || "" })}
        confirmLabel={t("examination.marksDivisions.confirm.saveLabel")}
        cancelLabel={t("examination.marksDivisions.confirm.cancelLabel")}
      />
    </Stack>
  );
}