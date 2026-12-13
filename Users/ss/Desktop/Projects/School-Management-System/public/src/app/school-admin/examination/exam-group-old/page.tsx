"use client";
import React, { useEffect, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { AiOutlinePlus } from "react-icons/ai"; // Added
import { useRouter } from "next/navigation"; // Added
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";
import {
  createExamGroup,
  fetchExamGroupsPaginated,
  readExamGroup,
  updateExamGroup,
  deleteExamGroup
} from "@/lib/api/examination/exam-group";
import { fetchExamTypes } from "@/lib/api/examination/exam-type";

export default function ExamGroupListPage() {
  const { t } = useTranslation();
  const [examGroups, setExamGroups] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filteredExamGroups, setFilteredExamGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [selectedExamGroup, setSelectedExamGroup] = useState<any | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({ name: "", examType: "", description: "" });
  const [originalForm, setOriginalForm] = useState({ name: "", examType: "", description: "" });
  const [formErrors, setFormErrors] = useState<{ name?: string; examType?: string }>({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [error, setError] = useState("");
  const [examTypes, setExamTypes] = useState<any[]>([]);
  const [loadingExamTypes, setLoadingExamTypes] = useState(true);
  const [errorExamTypes, setErrorExamTypes] = useState("");
  const router = useRouter(); // Added

  useEffect(() => {
    loadExamGroups(1, pageSize);
    const fetchData = async () => {
      setLoadingExamTypes(true);
      setErrorExamTypes("");
      try {
        const data = await fetchExamTypes();
        setExamTypes(data || []);
      } catch (e: any) {
        setErrorExamTypes(t("examination.examGroupOld.toast.loadExamTypesFailed", { message: e.message || "Unknown error" }));
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("examination.examGroupOld.toast.loadExamTypesFailedMessage")}
            subText={e?.message || ""}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } finally {
        setLoadingExamTypes(false);
      }
    };
    fetchData();
  }, []);

  const loadExamGroups = async (page: number = 1, size: number = pageSize) => {
    setLoading(true);
    setError("");
    try {
      const offset = (page - 1) * size;
      console.log(`Loading exam groups: page=${page}, pageSize=${size}, offset=${offset}`);
      const { data: apiData, total } = await fetchExamGroupsPaginated(page, size, search);
      console.log("exam groups --->", apiData);
      let list = Array.isArray(apiData) ? apiData : [];
      list = list.sort((a: any, b: any) => (b.id || 0) - (a.id || 0));
      console.log("Processed exam groups:", JSON.stringify(list, null, 2));
      setExamGroups(list);
      setFilteredExamGroups(list);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
      if (list.length === 0 && total === 0) {
        setError(t("examination.examGroupOld.error.noExamGroupsFound"));
      } else if (list.length > 0 && !list[0].name && !list[0].description) {
        setError(t("examination.examGroupOld.error.incompleteData"));
      }
    } catch (e: any) {
      console.error("Error loading exam groups:", e);
      setError(t("examination.examGroupOld.toast.loadFailed", { message: e.message || "Unknown error" }));
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.toast.loadFailedMessage")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setExamGroups([]);
      setFilteredExamGroups([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormMode("add");
    setSelectedExamGroup(null);
    setForm({ name: "", examType: "", description: "" });
    setOriginalForm({ name: "", examType: "", description: "" });
    setFormErrors({});
    setUpdateModalOpen(false);
  };

  const handleEdit = async (item: any) => {
    setFormMode("edit");
    setSelectedExamGroup(item);
    try {
      const data = await readExamGroup(item.id);
      const formData = {
        name: data.name || "",
        examType: data.exam_type?.toString() || "",
        description: data.description || ""
      };
      setForm(formData);
      setOriginalForm(formData);
    } catch (e) {
      const formData = {
        name: item.name || "",
        examType: item.exam_type?.toString() || "",
        description: item.description || ""
      };
      setForm(formData);
      setOriginalForm(formData);
    }
    setFormErrors({});
  };

  const handleCancel = () => {
    setFormMode("add");
    setSelectedExamGroup(null);
    setForm({ name: "", examType: "", description: "" });
    setOriginalForm({ name: "", examType: "", description: "" });
    setFormErrors({});
    setUpdateModalOpen(false);
  };

  const handleDelete = (item: any) => {
    setDeleteId(item.id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setLoading(true);
    try {
      await deleteExamGroup(deleteId);
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("examination.examGroupOld.toast.deleteSuccess")}
          subText={examGroups.find((eg) => eg.id === deleteId)?.name || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      await loadExamGroups(currentPage, pageSize);
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.toast.deleteFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const columns = [
    {
      header: <span className="text-xs whitespace-nowrap">{t("examination.examGroupOld.table.serialNo")}</span>,
      accessor: "index",
      className: "text-center w-8 font-semibold",
      cell: (_: unknown, row: any) => (currentPage - 1) * pageSize + filteredExamGroups.indexOf(row) + 1
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("examination.examGroupOld.table.name")}</span>,
      accessor: "name",
      cell: (_: any, row: any) => <div className="text-sm capitalize">{row.name || "-"}</div>
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("examination.examGroupOld.table.noOfExams")}</span>,
      accessor: "no_of_exams",
      cell: (_: any, row: any) => <div className="text-sm">{row.no_of_exams || "-"}</div>
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("examination.examGroupOld.table.examType")}</span>,
      accessor: "exam_type",
      cell: (_: any, row: any) => (
        <div className="text-sm">
          {examTypes.find((type) => type.id === row.exam_type)?.name || row.exam_type || "-"}
        </div>
      )
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("examination.examGroupOld.table.action")}</span>,
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          <button
            title={t("examination.examGroupOld.table.addExam")}
            onClick={() => router.push(`/school-admin/examination/exam-group-old/create-exam?groupId=${row.id}`)}
            className="cursor-pointer"
          >
            <AiOutlinePlus size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button title={t("examination.examGroupOld.table.edit")} onClick={() => handleEdit(row)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button title={t("examination.examGroupOld.table.delete")} onClick={() => handleDelete(row)} className="cursor-pointer">
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    loadExamGroups(1, pageSize);
  };

  const validate = () => {
    const errors: any = {};
    if (!form.name.trim()) {
      errors.name = t("examination.examGroupOld.form.errors.nameRequired");
    } else if (!/^[A-Za-z0-9 _()-]+$/.test(form.name)) {
      errors.name = t("examination.examGroupOld.form.errors.nameInvalid");
    }
    if (!form.examType.trim()) errors.examType = t("examination.examGroupOld.form.errors.examTypeRequired");
    return errors;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const hasFormChanged = () =>
    form.name !== originalForm.name ||
    form.examType !== originalForm.examType ||
    form.description !== originalForm.description;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (formMode === "edit" && selectedExamGroup && hasFormChanged()) {
      setUpdateModalOpen(true);
    } else if (formMode === "add") {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setFormLoading(true);
    try {
      await createExamGroup({
        name: form.name,
        exam_type: parseInt(form.examType), // Uses only the selected examType ID from dropdown
        description: form.description
      });
      toast.custom((toastId) => (
        <Toast type="success" message={t("examination.examGroupOld.toast.createSuccess")} subText={form.name} onClose={() => toast.dismiss(toastId.id)} />
      ));
      handleCancel();
      await loadExamGroups(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.toast.createFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!selectedExamGroup) return;
    setFormLoading(true);
    try {
      await updateExamGroup({
        id: selectedExamGroup.id,
        name: form.name,
        exam_type: parseInt(form.examType), // Uses only the selected examType ID from dropdown
        description: form.description
      });
      toast.custom((toastId) => (
        <Toast type="success" message={t("examination.examGroupOld.toast.updateSuccess")} subText={form.name} onClose={() => toast.dismiss(toastId.id)} />
      ));
      handleCancel();
      await loadExamGroups(currentPage, pageSize);
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.toast.updateFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setFormLoading(false);
      setUpdateModalOpen(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {formMode === "edit" ? t("examination.examGroupOld.form.editTitle") : t("examination.examGroupOld.form.addTitle")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("examination.examGroupOld.form.subtitle")}
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("examination.examGroupOld.form.name")} className="flex-1">
              <Input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("examination.examGroupOld.form.namePlaceholder")}
                className="w-full h-10"
              />
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <FormField label={t("examination.examGroupOld.form.examType")} className="flex-1">
              {loadingExamTypes ? (
                <div className="text-center text-gray-500">{t("examination.examGroupOld.form.loadingExamTypes")}</div>
              ) : errorExamTypes ? (
                <div className="text-red-500 text-sm">{errorExamTypes}</div>
              ) : (
                <select
                  name="examType"
                  value={form.examType}
                  onChange={handleChange}
                  className="w-full h-10 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                >
                  <option value="">{t("examination.examGroupOld.form.select")}</option>
                  {examTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              )}
              {formErrors.examType && <p className="text-sm text-red-500 mt-1">{formErrors.examType}</p>}
            </FormField>
            <FormField label={t("examination.examGroupOld.form.description")} className="flex-1">
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full text-sm h-10 border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] resize-none"
                placeholder={t("examination.examGroupOld.form.descriptionPlaceholder")}
              />
            </FormField>
            <div className="pt-3 flex gap-2">
              <button
                type="submit"
                disabled={formLoading || (formMode === "edit" && !hasFormChanged())}
                className={`mt-3 bg-[#4E99AD] text-white px-4 py-1.5 rounded-md ${formLoading || (formMode === "edit" && !hasFormChanged()) ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {formMode === "edit" ? (formLoading ? t("examination.examGroupOld.form.buttons.updating") : t("examination.examGroupOld.form.buttons.update")) : formLoading ? t("examination.examGroupOld.form.buttons.saving") : t("examination.examGroupOld.form.buttons.save")}
              </button>
              {formMode === "edit" && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-3 bg-gray-500 text-white px-4 py-1.5 rounded-md"
                >
                  {t("examination.examGroupOld.form.buttons.cancel")}
                </button>
              )}
            </div>
          </Flex>
        </form>
      </section>

      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.examGroupOld.list.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.examGroupOld.list.subtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t("examination.examGroupOld.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        <div className="p-4">
          {error && <div className="text-red-600 mb-4">{error}</div>}
          <CommonTable
            columns={columns}
            data={filteredExamGroups}
            loading={loading}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={(page) => loadExamGroups(page, pageSize)}
            onPageSizeChange={(size) => {
              setPageSize(size);
              loadExamGroups(1, size);
            }}
            // pageSizeOptions={[10, 20, 50, 100]}
            className="min-w-[600px] divide-y divide-gray-200 text-xs sm:text-sm"
          />
          <div className="text-xs text-gray-500 mt-4">
            {t("examination.examGroupOld.list.records", { 
              start: (currentPage - 1) * pageSize + 1, 
              end: Math.min(currentPage * pageSize, totalItems), 
              total: totalItems 
            })}
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.examGroupOld.confirm.deleteTitle")}
        message={t("examination.examGroupOld.confirm.deleteMessage")}
        confirmLabel={t("examination.examGroupOld.confirm.confirmLabel")}
        cancelLabel={t("examination.examGroupOld.confirm.cancelLabel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("examination.examGroupOld.confirm.updateTitle")}
        message={t("examination.examGroupOld.confirm.updateMessage")}
        confirmLabel={t("examination.examGroupOld.confirm.updateConfirmLabel")}
        cancelLabel={t("examination.examGroupOld.confirm.cancelLabel")}
        type="save"
      />
    </Stack>
  );
}
