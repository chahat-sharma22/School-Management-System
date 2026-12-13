"use client";
import React, { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { listFeesTypes, deleteFeesType, createFeesType, updateFeesType } from "@/lib/api/fees-type";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

export default function FeesTypeListPage() {
  const { t } = useTranslation();
  const [feesTypes, setFeesTypes] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filteredFeesTypes, setFilteredFeesTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [selectedFeesType, setSelectedFeesType] = useState<any | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState({ name: "", fees_code: "", description: "" });
  const [formErrors, setFormErrors] = useState<{ name?: string; fees_code?: string; description?: string }>({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [isFormChanged, setIsFormChanged] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [error, setError] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Fees Collection", "Fees Type")


  useEffect(() => {
    loadFeesTypes(1, pageSize);
  }, []);

  useEffect(() => {
    if (formMode === "edit" && selectedFeesType) {
      const hasChanged =
        form.name !== (selectedFeesType.name || "") ||
        form.fees_code !== (selectedFeesType.fees_code || "") ||
        form.description !== (selectedFeesType.description || "");
      setIsFormChanged(hasChanged);
    } else {
      setIsFormChanged(false);
    }
  }, [form, selectedFeesType, formMode]);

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
              ["description", "ilike", `%${search}%`],
              ["fees_code", "ilike", `%${search}%`],
            ]
          ]
        ]
      );
    }

    return filters;
  };

  const loadFeesTypes = async (page: number = 1, size: number = pageSize) => {
    setLoading(true);
    setError("");
    try {
      const offset = (page - 1) * size;
      console.log(`Loading fees types: page=${page}, pageSize=${size}, offset=${offset}`);
      const data = await listFeesTypes({ offset, limit: size });
      console.log("API response:", JSON.stringify(data, null, 2));
      const list = Array.isArray(data.result) ? data.result : [];
      console.log("Processed fees types:", JSON.stringify(list, null, 2));
      setFeesTypes(list);
      setFilteredFeesTypes(list);
      setTotalItems(data.count || list.length);
      setCurrentPage(page);
      setPageSize(size);
      if (list.length === 0 && data.count === 0) {
        setError(t("feesDetails.common.noData"));
      } else if (list.length > 0 && !list[0].name && !list[0].fees_code) {
        setError(t("common.error"));
      }
    } catch (e: any) {
      // console.error('Error loading fees types:', e);
      // setError(`Failed to load fees types: ${e.message || "Unknown error"}`);
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to load fees types"
      //     subText={e?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
      setFeesTypes([]);
      setFilteredFeesTypes([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setFormMode("add");
    setSelectedFeesType(null);
    setForm({ name: "", fees_code: "", description: "" });
    setFormErrors({});
    setIsFormChanged(false);
    setUpdateModalOpen(false);
  };

  const handleEdit = (item: any) => {
    setFormMode("edit");
    setSelectedFeesType(item);
    setForm({ name: item.name || "", fees_code: item.fees_code || "", description: item.description || "" });
    setFormErrors({});
    setIsFormChanged(false);
  };

  const handleCancel = () => {
    setFormMode("add");
    setSelectedFeesType(null);
    setForm({ name: "", fees_code: "", description: "" });
    setFormErrors({});
    setIsFormChanged(false);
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
      await deleteFeesType(deleteId);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Fees Type deleted!"
          subText={feesTypes.find((ft) => ft.id === deleteId)?.name || ""}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      await loadFeesTypes(currentPage, pageSize);
    } catch (e: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to delete fees type"
      //     subText={e?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const columns = [
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesDetails.common.sno")}</span>,
      accessor: "index",
      className: "text-center w-8 font-semibold",
      cell: (_: unknown, row: any) => (currentPage - 1) * pageSize + filteredFeesTypes.indexOf(row) + 1
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesDetails.common.name")}</span>,
      accessor: "name",
      cell: (_: any, row: any) => <div className="text-sm capitalize">{row.name || "-"}</div>
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesDetails.type.form.codeLabel")}</span>,
      accessor: "fees_code",
      cell: (_: any, row: any) => <div className="text-sm">{row.fees_code || "-"}</div>
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesDetails.common.description")}</span>,
      accessor: "description",
      cell: (_: any, row: any) => <div className="text-sm">{row.description || "-"}</div>
    },
    {
      header: <span className="text-xs whitespace-nowrap">{t("feesDetails.common.action")}</span>,
      accessor: "action",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && (
            <button title={t("common.edit", { defaultValue: "Edit" })} onClick={() => handleEdit(row)} className="cursor-pointer">
              <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
            </button>
          )}
          {actions?.includes("DELETE") && (
            <button title={t("common.delete", { defaultValue: "Delete" })} onClick={() => handleDelete(row)} className="cursor-pointer">
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button>
          )}
        </div>
      )
    }
  ];

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (!e.target.value.trim()) {
      setFilteredFeesTypes(feesTypes);
    } else {
      setFilteredFeesTypes(
        feesTypes.filter(
          (item: any) =>
            item.name?.toLowerCase().includes(e.target.value.toLowerCase()) ||
            item.fees_code?.toLowerCase().includes(e.target.value.toLowerCase())
        )
      );
    }
  };

  const validate = () => {
    const errors: any = {};
    if (!form.name.trim()) {
      errors.name = t("feesDetails.type.form.validation.nameRequired");
    } else if (!/^[A-Za-z\s]+$/.test(form.name)) {
      errors.name = t("feesDetails.type.form.validation.namePattern");
    }
    if (!form.fees_code.trim()) {
      errors.fees_code = t("feesDetails.type.form.validation.codeRequired");
    }
    return errors;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (formMode === "edit" && selectedFeesType) {
      if (isFormChanged) {
        setUpdateModalOpen(true);
      }
    } else {
      await performCreate();
    }
  };

  const performCreate = async () => {
    setFormLoading(true);
    try {
      await createFeesType({ name: form.name, fees_code: form.fees_code, description: form.description });
      toast.custom((tTo) => (
        <Toast type="success" message={t("feesDetails.type.toast.created")} subText={form.name} onClose={() => toast.dismiss(tTo.id)} />
      ));
      handleCancel();
      await loadFeesTypes(currentPage, pageSize);
    } catch (err: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to add Fees Type"
      //     subText={err?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setFormLoading(false);
    }
  };

  const confirmUpdate = async () => {
    if (!selectedFeesType) return;
    setFormLoading(true);
    try {
      await updateFeesType(selectedFeesType.id, {
        name: form.name,
        fees_code: form.fees_code,
        description: form.description
      });
      toast.custom((tTo) => (
        <Toast type="success" message={t("feesDetails.type.toast.updated")} subText={form.name} onClose={() => toast.dismiss(tTo.id)} />
      ));
      handleCancel();
      await loadFeesTypes(currentPage, pageSize);
    } catch (err: any) {
      // toast.custom((t) => (
      //   <Toast
      //     type="error"
      //     message="Failed to update Fees Type"
      //     subText={err?.message || ""}
      //     onClose={() => toast.dismiss(t.id)}
      //   />
      // ));
    } finally {
      setFormLoading(false);
      setUpdateModalOpen(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center p-4">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <MdShield size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {formMode === "edit" ? t("feesDetails.type.titleEdit") : t("feesDetails.type.titleAdd")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {t("feesDetails.type.subtitle")}
            </div>
          </div>
        </div>
        {(actions?.includes("ADD") || actions?.includes("EDIT")) && (<form onSubmit={handleSubmit} className="max-w-screen-2xl w-full p-4 flex flex-col gap-4 items-center">
          <Flex gap={4} className="w-full items-end">
            <FormField label={t("feesDetails.type.form.nameLabel")} className="flex-1">
              <Input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("feesDetails.type.form.namePlaceholder")}
                className="w-full h-10"
              />
              {formErrors.name && <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>}
            </FormField>
            <FormField label={t("feesDetails.type.form.codeLabel")} className="flex-1">
              <Input
                name="fees_code"
                value={form.fees_code}
                onChange={handleChange}
                placeholder={t("feesDetails.type.form.codePlaceholder")}
                className="w-full h-10"
              />
              {formErrors.fees_code && <p className="text-sm text-red-500 mt-1">{formErrors.fees_code}</p>}
            </FormField>
            <FormField label={t("feesDetails.type.form.descriptionLabel")} className="flex-1">
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                className="w-full text-sm h-10 border border-gray-300 rounded px-3 py-2 resize-none"
                placeholder={t("feesDetails.type.form.descriptionPlaceholder")}
              />
            </FormField>
            <div className="pt-5 flex gap-2">
              <button
                type="submit"
                disabled={formLoading || (formMode === "edit" && !isFormChanged)}
                className={`bg-[#4E99AD] mt-1 text-white px-4 py-1.5 rounded-md ${formLoading || (formMode === "edit" && !isFormChanged) ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {formMode === "edit" ? actions?.includes("EDIT") && (formLoading ? t("feesDetails.common.updating") : t("feesDetails.common.update")) : actions?.includes("ADD") &&
                  (formLoading
                    ? t("feesDetails.common.saving")
                    : t("feesDetails.common.save"))}
              </button>
              {formMode === "edit" && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-1 bg-gray-500 text-white px-4 py-1.5 rounded-md"
                >
                  {t("feesDetails.common.cancel")}
                </button>
              )}
            </div>
          </Flex>
        </form>)}
      </section>

      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("feesDetails.type.listTitle")}</h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("feesDetails.type.listSubtitle")}
              </div>
            </div>
          </div>
          <div className="w-full md:w-auto max-w-lg">
            <FormField>
              <Flex gap={4} className="items-end">
                <Input
                  placeholder={t("feesDetails.type.searchPlaceholder")}
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10"
                />
                <ExportMenu
                  model="school.fees.type"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={[
                    "name",
                    "fees_code",
                    "description"
                  ]}
                  fileName="fee_type"
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildExportFilters(search)}
                  disabled={loading || totalItems === 0}
                />
              </Flex>
            </FormField>
          </div>
        </Flex>
        <div className="p-4">
          {error && <div className="text-red-600 mb-4">{error}</div>}
          {actions?.includes("VIEW") && (
            <div ref={tableRef} className="table-print-container">
            <CommonTable
              columns={columns}
              data={filteredFeesTypes}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={(page) => loadFeesTypes(page, pageSize)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                loadFeesTypes(1, size);
              }}
              // pageSizeOptions={[10, 20, 50, 100]}
              className="min-w-[600px] divide-y divide-gray-200 text-xs sm:text-sm"
            />
            </div>
          )}
          {/* {filteredFeesTypes.length > 0 && (
            <div className="text-xs text-gray-500 mt-4">
              Records: {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, totalItems)} of {totalItems}
            </div>
          )} */}
          {/* {filteredFeesTypes.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-400">
              <div>No data available in table</div>
              <div className="mt-4">
                <span className="text-green-700">&larr; Add new record or search with different criteria.</span>
              </div>
            </div>
          )} */}
        </div>
      </section>

      {loading && <div className="text-center text-gray-500">{t("feesDetails.common.loading")}</div>}

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("feesDetails.type.confirm.deleteTitle")}
        message={t("feesDetails.type.confirm.deleteMessage")}
        confirmLabel={t("feesDetails.common.yesDelete")}
        cancelLabel={t("feesDetails.common.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        onConfirm={confirmUpdate}
        title={t("feesDetails.type.confirm.updateTitle")}
        message={t("feesDetails.type.confirm.updateMessage")}
        confirmLabel={t("feesDetails.common.yesUpdate")}
        cancelLabel={t("feesDetails.common.cancel")}
        type="save"
      />
    </Stack>
  );
}
