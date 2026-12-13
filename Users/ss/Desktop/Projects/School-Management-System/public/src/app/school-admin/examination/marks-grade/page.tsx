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
import { PiExam, PiExamFill } from "react-icons/pi";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { 
  createMarksGrade, 
  fetchMarksGradesPaginated, 
  updateMarksGrade, 
  deleteMarksGrade 
} from "@/lib/api/examination/marks-grade";
import { fetchExamTypes } from "@/lib/api/examination/exam-type";
import { useTranslation } from "react-i18next";

interface MarksGradeRow {
  [key: string]: unknown;
  id: number;
  name: string;
  exam_type: number;
  percent_from: number;
  percent_upto: number;
  grade_point: string;
  description: string;
}

interface ExamTypeOption {
  id: number;
  name: string;
}

export default function MarksGradePage() {
  const { t } = useTranslation();

  // Validation schema with translations
  const marksGradeSchema = React.useMemo(() => yup.object({
    examType: yup
      .number()
      .typeError(t("examination.marksGrade.form.errors.examTypeRequired"))
      .required(t("examination.marksGrade.form.errors.examTypeRequired"))
      .min(1, t("examination.marksGrade.form.errors.examTypeRequired")),
    gradeName: yup.string().required(t("examination.marksGrade.form.errors.gradeNameRequired")),
    percentFrom: yup
      .number()
      .typeError(t("examination.marksGrade.form.errors.percentageFromRequired"))
      .required(t("examination.marksGrade.form.errors.percentageFromRequired"))
      .min(0, t("examination.marksGrade.form.errors.percentageMin"))
      .max(100, t("examination.marksGrade.form.errors.percentageMax")),
    percentUpto: yup
      .number()
      .typeError(t("examination.marksGrade.form.errors.percentageToRequired"))
      .required(t("examination.marksGrade.form.errors.percentageToRequired"))
      .min(0, t("examination.marksGrade.form.errors.percentageMin"))
      .max(100, t("examination.marksGrade.form.errors.percentageMax"))
      .test("greater-than-from", t("examination.marksGrade.form.errors.percentageToGreater"), function(value) {
        const { percentFrom } = this.parent;
        if (percentFrom && value) {
          return value > percentFrom;
        }
        return true;
      }),
    gradePoint: yup.string().required(t("examination.marksGrade.form.errors.gradePointRequired")),
    description: yup.string().required(t("examination.marksGrade.form.errors.descriptionRequired")),
  }), [t]);

  type MarksGradeFormData = yup.InferType<typeof marksGradeSchema>;

  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
    clearErrors,
  } = useForm<MarksGradeFormData>({
    resolver: yupResolver(marksGradeSchema),
    defaultValues: {
      examType: undefined,
      gradeName: "",
      percentFrom: undefined,
      percentUpto: undefined,
      gradePoint: "",
      description: "",
    },
  });

  const [allMarksGrades, setAllMarksGrades] = useState<MarksGradeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [examTypeOptions, setExamTypeOptions] = useState<ExamTypeOption[]>([]);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editingGrade, setEditingGrade] = useState<MarksGradeRow | null>(null);
  
  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [gradeToDelete, setGradeToDelete] = useState<MarksGradeRow | null>(null);
  
  // Save confirmation modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingGradeData, setPendingGradeData] = useState<{
    examType: number;
    gradeName: string;
    percentFrom: number;
    percentUpto: number;
    gradePoint: string;
    description: string;
  } | null>(null);

  const fetchMarksGradesData = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchMarksGradesPaginated(currentPage, pageSize, search);
      if (response?.data) {
        setAllMarksGrades(response.data);
        setTotalItems(response.total || 0);
        setTotalPages(response.totalPages || 0);
      } else {
        setAllMarksGrades([]);
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("examination.marksGrade.toast.fetchFailed"));
      // Set empty array on error
      setAllMarksGrades([]);
      setTotalItems(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  // Client-side search filter for additional fields
  const filteredMarksGrades = useMemo(() => {
    if (!search.trim()) return allMarksGrades;
    
    const searchTerm = search.toLowerCase();
    return allMarksGrades.filter((grade) => {
      const name = grade.name?.toString().toLowerCase() || '';
      // Use exam_type. from the response if available, otherwise fallback to lookup
      const examTypeObj = (grade["exam_type."] || grade["exam_type"]) as { name?: string; id?: number } | undefined;
      const examTypeName = examTypeObj?.name?.toLowerCase() || 
        (examTypeOptions.find(et => et.id === grade.exam_type)?.name?.toLowerCase() || '');
      const percentFrom = grade.percent_from;
      const percentUpto = grade.percent_upto;
      const gradePoint = grade.grade_point?.toString().toLowerCase() || '';
      const description = grade.description?.toString().toLowerCase() || '';
      
      // Handle Tryton Decimal objects for percentage values
      let percentFromStr = '';
      let percentUptoStr = '';
      
      if (percentFrom && typeof percentFrom === 'object' && 'decimal' in percentFrom) {
        percentFromStr = (percentFrom as any).decimal.toString();
      } else {
        percentFromStr = percentFrom?.toString() || '';
      }
      
      if (percentUpto && typeof percentUpto === 'object' && 'decimal' in percentUpto) {
        percentUptoStr = (percentUpto as any).decimal.toString();
      } else {
        percentUptoStr = percentUpto?.toString() || '';
      }
      
      return name.includes(searchTerm) ||
             examTypeName.includes(searchTerm) ||
             percentFromStr.includes(searchTerm) ||
             percentUptoStr.includes(searchTerm) ||
             gradePoint.includes(searchTerm) ||
             description.includes(searchTerm);
    });
  }, [search, allMarksGrades, examTypeOptions]);

  // Group grades by exam type

  const groupedGrades = useMemo(() => {
    const groups: { [key: string]: MarksGradeRow[] } = {};
    
    filteredMarksGrades.forEach(grade => {
      // Use exam_type. from the response if available, otherwise fallback to lookup
      const examTypeObj = (grade["exam_type."] || grade["exam_type"]) as { name?: string; id?: number } | undefined;
      const examTypeName = examTypeObj?.name || 
        (examTypeOptions.find(et => et.id === grade.exam_type)?.name || 
         t("examination.marksGrade.table.examTypePrefix", { id: grade.exam_type }));      
      if (!groups[examTypeName]) {
        groups[examTypeName] = [];
      }
      groups[examTypeName].push(grade);
    });
    
    // Create separate rows for each grade, but group by exam type
    const result: any[] = [];
    Object.entries(groups).forEach(([examTypeName, grades]) => {
      const sortedGrades = grades.sort((a, b) => {
        // Sort by grade name (A+, A, B+, B, etc.) - keep this hardcoded as it's a logical ordering, not user-facing
        const gradeOrder = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];
        const aIndex = gradeOrder.indexOf(a.name);
        const bIndex = gradeOrder.indexOf(b.name);
        return aIndex - bIndex;
      });
      
      sortedGrades.forEach((grade, index) => {
        result.push({
          examTypeName: index === 0 ? examTypeName : '', // Show exam type only for first grade
          grade: grade // Single grade per row
        });
      });
    });
    
    return result;
  }, [filteredMarksGrades, examTypeOptions, t]);

  const columns: Column<any>[] = [
    {
      header: t("examination.marksGrade.table.examType"),
      accessor: "examTypeName",
      cell: (_: unknown, row: any) => (
        <div className="text-gray-600 font-medium text-sm">
          {row.examTypeName}
        </div>
      ),
    },
    {
      header: t("examination.marksGrade.table.grade"),
      accessor: "gradeName",
      cell: (_: unknown, row: any) => (
        <div className="text-gray-600 font-medium text-sm">
          {row.grade.name}
        </div>
      ),
    },
    {
      header: t("examination.marksGrade.table.percentFromUpto"),
      accessor: "percentRange",
      cell: (_: unknown, row: any) => (
        <div className="text-gray-600 text-sm">
          {(() => {
            const grade = row.grade;
            const percentFrom = grade.percent_from;
            const percentUpto = grade.percent_upto;
            
            let percentFromValue = '';
            let percentUptoValue = '';
            
            if (percentFrom && typeof percentFrom === 'object' && 'decimal' in percentFrom) {
              percentFromValue = (percentFrom as any).decimal.toString();
            } else if (typeof percentFrom === 'number') {
              percentFromValue = percentFrom.toString();
            } else {
              percentFromValue = String(percentFrom || '');
            }
            
            if (percentUpto && typeof percentUpto === 'object' && 'decimal' in percentUpto) {
              percentUptoValue = (percentUpto as any).decimal.toString();
            } else if (typeof percentUpto === 'number') {
              percentUptoValue = percentUpto.toString();
            } else {
              percentUptoValue = String(percentUpto || '');
            }
            
            if (percentFromValue && percentUptoValue) {
              return `${percentFromValue}.00 ${t("examination.marksGrade.table.to")} ${percentUptoValue}.00`;
            }
            return t("examination.marksGrade.table.na");
          })()}
        </div>
      ),
    },
    {
      header: t("examination.marksGrade.table.gradePoint"),
      accessor: "gradePoint",
      cell: (_: unknown, row: any) => (
        <div className="text-gray-600 text-sm">
          {row.grade.grade_point || "0.0"}
        </div>
      ),
    },
    {
      header: t("examination.marksGrade.table.description"),
      accessor: "description",
      cell: (_: unknown, row: any) => (
        <div className="text-gray-600 text-sm">
          {row.grade.description || t("examination.marksGrade.table.na")}
        </div>
      ),
    },
    {
      header: t("examination.marksGrade.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: any) => (
        <div className="flex items-center gap-4">
          <button
            type="button"
            title={t("examination.marksGrade.table.edit")}
            className="cursor-pointer"
            onClick={() => handleEdit(row.grade)}
            disabled={loading}
          >
            <RiEdit2Fill size={22} className="text-gray-500 hover:text-[#4E99AD]" />
          </button>
          <button
            type="button"
            title={t("examination.marksGrade.table.delete")}
            className="cursor-pointer"
            onClick={() => openDeleteModal(row.grade)}
            disabled={loading}
          >
            <RiDeleteBin5Fill size={22} className="text-gray-500 hover:text-red-600" />
          </button>
        </div>
      ),
    },
  ];

  const fetchExamTypeOptions = async (): Promise<void> => {
    try {
      const response = await fetchExamTypes();
      if (response) {
        setExamTypeOptions(response);
      } else {
        setExamTypeOptions([]);
      }
    } catch (e) {
      console.error('Failed to fetch exam types:', e);
      setExamTypeOptions([]);
    }
  };

  // Fetch marks grades on mount and when search or pagination changes
  useEffect(() => {
    fetchMarksGradesData();
  }, [search, currentPage, pageSize]);

  // Fetch exam type options on mount
  useEffect(() => {
    fetchExamTypeOptions();
  }, []);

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
  const handleSubmitForm = async (data: MarksGradeFormData) => {
    const { examType, gradeName, percentFrom, percentUpto, gradePoint, description } = data;
    
    if (isEditing) {
      // Show save confirmation modal for editing
      setPendingGradeData({
        examType,
        gradeName,
        percentFrom,
        percentUpto,
        gradePoint,
        description,
      });
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new grade
      await performSave(examType, gradeName, percentFrom, percentUpto, gradePoint, description);
    }
  };

  const performSave = async (
    examType: number,
    gradeName: string,
    percentFrom: number,
    percentUpto: number,
    gradePoint: string,
    description: string
  ) => {
    try {
      if (isEditing && editingGrade) {
        // Update existing grade using API
        await updateMarksGrade({
          id: editingGrade.id,
          exam_type: examType,
          name: gradeName,
          percent_from: percentFrom,
          percent_upto: percentUpto,
          grade_point: gradePoint,
          description,
        });
        
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.marksGrade.toast.updateSuccess")}
            subText={gradeName}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        // Create new grade using API
        await createMarksGrade({
          exam_type: examType,
          name: gradeName,
          percent_from: percentFrom,
          percent_upto: percentUpto,
          grade_point: gradePoint,
          description,
        });
        
        toast.custom((toastId) => (
          <Toast
            type="info"
            message={t("examination.marksGrade.toast.createSuccess")}
            subText={gradeName}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
      
      // Reset to first page and refresh data
      setCurrentPage(1);
      await fetchMarksGradesData();
      handleCancelEdit();
    } catch (err: unknown) {
      // Clear any backend error messages that might override Yup validation
      clearErrors();
      
      // Show generic error toast instead of setting form errors
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={isEditing ? t("examination.marksGrade.toast.updateFailed") : t("examination.marksGrade.toast.createFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  };

  const confirmSave = async () => {
    if (pendingGradeData) {
      await performSave(
        pendingGradeData.examType,
        pendingGradeData.gradeName,
        pendingGradeData.percentFrom,
        pendingGradeData.percentUpto,
        pendingGradeData.gradePoint,
        pendingGradeData.description
      );
    }
    setSaveModalOpen(false);
    setPendingGradeData(null);
  };

  const handleEdit = (grade: MarksGradeRow) => {
    setIsEditing(true);
    setEditingGrade(grade);
    
    // Handle Tryton Decimal objects for percentage values
    const percentFrom = grade.percent_from;
    const percentUpto = grade.percent_upto;
    
    let percentFromValue: number;
    let percentUptoValue: number;
    
    if (percentFrom && typeof percentFrom === 'object' && 'decimal' in percentFrom) {
      percentFromValue = parseFloat((percentFrom as any).decimal);
    } else {
      percentFromValue = typeof percentFrom === 'number' ? percentFrom : parseFloat(String(percentFrom || 0));
    }
    
    if (percentUpto && typeof percentUpto === 'object' && 'decimal' in percentUpto) {
      percentUptoValue = parseFloat((percentUpto as any).decimal);
    } else {
      percentUptoValue = typeof percentUpto === 'number' ? percentUpto : parseFloat(String(percentUpto || 0));
    }
    
    setValue('examType', grade.exam_type);
    setValue('gradeName', grade.name);
    setValue('percentFrom', percentFromValue);
    setValue('percentUpto', percentUptoValue);
    setValue('gradePoint', grade.grade_point);
    setValue('description', grade.description);
    clearErrors();
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingGrade(null);
    reset();
    clearErrors();
  };

  const openDeleteModal = (grade: MarksGradeRow) => {
    setGradeToDelete(grade);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!gradeToDelete) return;
    setLoading(true);
    try {
      // Delete grade using API
      await deleteMarksGrade(gradeToDelete.id);
      
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.marksGrade.toast.deleteSuccess")}
          subText={gradeToDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      
      // Check if we need to go to previous page after deletion
      if (allMarksGrades.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      } else {
        // Refresh the data after delete
        await fetchMarksGradesData();
      }
    } catch {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to delete marks grade. Please try again."
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setGradeToDelete(null);
    }
  };

  // Check if there are changes in the form
  const hasChanges = 
    watch("examType") !== (editingGrade?.exam_type || 0) ||
    watch("gradeName") !== (editingGrade?.name || "") ||
    watch("percentFrom") !== (editingGrade?.percent_from || 0) ||
    watch("percentUpto") !== (editingGrade?.percent_upto || 0) ||
    watch("gradePoint") !== (editingGrade?.grade_point || "") ||
    watch("description") !== (editingGrade?.description || "");

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <PiExam size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("examination.marksGrade.form.editTitle") : t("examination.marksGrade.form.addTitle")}
            </h2>
                          <div className="text-[12.5px]  font-heading font-normal tracking-wide text-gray-400 mt-1">
                {isEditing 
                  ? t("examination.marksGrade.form.editingSubtitle", { 
                      examType: (editingGrade?.["exam_type."] as any)?.name || 
                                examTypeOptions.find(et => et.id === editingGrade?.exam_type)?.name || "" 
                    })
                  : t("examination.marksGrade.form.addSubtitle")
                }
              </div>
          </div>
        </div>
        <form
          onSubmit={handleSubmit(handleSubmitForm)}
          className="max-w-screen-2xl w-full p-4 flex flex-col gap-4  items-center"
        >
          <Flex gap={4} className="w-full items-end">
            <FormField
              label={t("examination.marksGrade.form.examType")}
              required
              className="flex-1"
            >
              <select
                {...register("examType", { 
                  valueAsNumber: true,
                  validate: (value) => value && value > 0 || t("examination.marksGrade.form.errors.examTypeRequired")
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-transparent"
              >
                <option value="">{t("examination.marksGrade.form.selectExamType")}</option>
                {examTypeOptions.map((examType) => (
                  <option key={examType.id} value={examType.id}>
                    {examType.name}
                  </option>
                ))}
              </select>
              {errors.examType && <p className="text-red-500 text-xs">{errors.examType.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksGrade.form.gradeName")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("examination.marksGrade.form.gradeNamePlaceholder")}
                maxLength={10}
                {...register("gradeName")}
                className="flex-1"
              />
              {errors.gradeName && <p className="text-red-500 text-xs">{errors.gradeName.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksGrade.form.gradePoint")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("examination.marksGrade.form.gradePointPlaceholder")}
                maxLength={5}
                {...register("gradePoint")}
                className="flex-1"
              />
              {errors.gradePoint && <p className="text-red-500 text-xs">{errors.gradePoint.message}</p>}
            </FormField>
          </Flex>
          
          <Flex gap={4} className="w-full items-end">
            <FormField
              label={t("examination.marksGrade.form.percentFrom")}
              required
              className="flex-1"
            >
              <Input
                type="text"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksGrade.form.percentFromPlaceholder")}
                {...register("percentFrom", { valueAsNumber: true })}
              />
              {errors.percentFrom && <p className="text-red-500 text-xs">{errors.percentFrom.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksGrade.form.percentUpto")}
              required
              className="flex-1"
            >
              <Input
                type="text"
                min="0"
                max="100"
                step="0.01"
                placeholder={t("examination.marksGrade.form.percentUptoPlaceholder")}
                {...register("percentUpto", { valueAsNumber: true })}
              />
              {errors.percentUpto && <p className="text-red-500 text-xs">{errors.percentUpto.message}</p>}
            </FormField>
            <FormField
              label={t("examination.marksGrade.form.description")}
              required
              className="flex-1"
            >
              <Input
                placeholder={t("examination.marksGrade.form.descriptionPlaceholder")}
                maxLength={100}
                {...register("description")}
                className="flex-1"
              />
              {errors.description && <p className="text-red-500 text-xs">{errors.description.message}</p>}
            </FormField>
          </Flex>
          
          <div className="flex justify-end w-full">
            {isEditing ? (
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!hasChanges || isSubmitting}
                  className={`px-6 py-1.5 rounded ${
                    hasChanges && !isSubmitting
                      ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  {isSubmitting ? t("examination.marksGrade.form.buttons.saving") : t("examination.marksGrade.form.buttons.save")}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSubmitting}
                  className="px-6 py-1.5 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  {t("examination.marksGrade.form.buttons.cancel")}
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="bg-[#4E99AD] text-white px-6 py-1.5 rounded"
                disabled={isSubmitting}
              >
                {isSubmitting ? t("examination.marksGrade.form.buttons.adding") : t("examination.marksGrade.form.buttons.add")}
              </button>
            )}
          </div>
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
        <h2 className="text-lg font-semibold text-gray-900">{t("examination.marksGrade.list.title")}</h2>
        <p className="text-[12.5px] text-gray-400">
          {t("examination.marksGrade.list.subtitle")}
        </p>
      </div>
    </div>

    {/* Search + Export */}
    <div className="flex items-center gap-3 mt-3 md:mt-0">
      <Input
        placeholder={t("examination.marksGrade.searchPlaceholder")}
        value={search}
        onChange={handleSearchChange}
        className="w-64 h-10   placeholder:text-gray-400/60 placeholder:font-normal"
      />
    
    </div>
  </div>

  {/* Table */}
  <div className="table-print-container">
    <CommonTable<any>
      columns={columns}
      data={groupedGrades}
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
        title={t("examination.marksGrade.confirm.deleteTitle")}
        message={t("examination.marksGrade.confirm.deleteMessage", { name: gradeToDelete?.name || "" })}
        confirmLabel={t("examination.marksGrade.confirm.deleteLabel")}
        cancelLabel={t("examination.marksGrade.confirm.cancelLabel")}
      />
      
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("examination.marksGrade.confirm.saveTitle")}
        message={t("examination.marksGrade.confirm.saveMessage", { name: pendingGradeData?.gradeName || "" })}
        confirmLabel={t("examination.marksGrade.confirm.saveLabel")}
        cancelLabel={t("examination.marksGrade.confirm.cancelLabel")}
      />
    </Stack>
  );
}
