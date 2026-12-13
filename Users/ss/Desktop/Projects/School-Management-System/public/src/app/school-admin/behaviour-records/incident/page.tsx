"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  ReactEventHandler,
  ReactHTMLElement,
} from "react";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import CommonTable from "@/components/ui/CommonTable";
import { z } from "zod"; // Add this import at the top

import {
  addIncident,
  fetchIncidentsOriginal,
  EditIncidentDetails,
  DeleteIncident,
} from "@/lib/api/behaviourModule/incidentDetails";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { TbSectionFilled, TbSection } from "react-icons/tb";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import RadioButton from "@/components/ui/RadioButton";
import ExportMenu from "@/components/ui/ExportMenu";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

// Note: Schema validation messages will be set dynamically in the component
const createIncidentSchema = (t: (key: string) => string) => z.object({
  title: z
    .string()
    .min(1, t("behaviourRecords.incident.validation.titleRequired"))
    .max(100, t("behaviourRecords.incident.validation.titleMaxLength")),
  point: z.string().min(1, t("behaviourRecords.incident.validation.pointRequired")),
  description: z
    .string()
    .min(1, t("behaviourRecords.incident.validation.descriptionRequired"))
    .max(500, t("behaviourRecords.incident.validation.descriptionMaxLength")),
  negativeIncident: z.boolean(),
});
interface Incident {
  id: any;
  description: string;
  is_negative: string;
  point: string;
  title: string;
}

// Define a local Column type for Section
interface Column<T = Record<string, unknown>> {
  header: string | React.ReactNode;
  accessor: string;
  cell?: ((value: unknown, row: T) => React.ReactNode) | React.ReactNode;
  className?: string;
}

export default function IncidentsPage() {
  const { t } = useTranslation();
  const incidentSchema = useMemo(() => createIncidentSchema(t), [t]);
  const [negativeIncident, setNegativeIncident] = useState<boolean>(false);
  const [incidentTitle, setIncidentTitle] = useState("");
  const [title, setTitle] = useState("");
  const [point, setPoint] = useState("");
  const [description, setDescription] = useState("");
  const [allIncidents, setAllIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [originalIncidentTitle, setOriginalIncidentTitle] = useState("");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [incidentToDelete, setIncidentToDelete] = useState<Incident | null>(
    null
  );
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const actions = getModuleActions("Behaviour Records", "Incident")
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pendingSectionName, setPendingSectionName] = useState("");
  const [pendingTitle, setPendingTitle] = useState("");
  const [pendingPoint, setPendingPoint] = useState("");
  const [pendingDescription, setPendingDescription] = useState("");
  const [pendingNegativeIncident, setPendingNegativeIncident] =
    useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    title?: string;
    point?: string;
    description?: string;
    negativeIncident?: boolean;
  }>({});
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);

  const fetchIncidentsData = async (page = 1, size = 10): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      // For now, use the original function to get all data
      const res = await fetchIncidentsOriginal();

      // Handle different response formats
      let records = [];
      let total = 0;

      if (Array.isArray(res)) {
        records = res;
        total = res.length;
      } else if (res && res.result && Array.isArray(res.result)) {
        records = res.result;
        total = res.result.length;
      } else if (res && res.result && res.result.records) {
        records = res.result.records;
        total = res.result.total || res.result.records.length;
      } else {
        records = [];
        total = 0;
      }

      setAllIncidents(records.sort((a: Incident, b: Incident) => b.id - a.id));

      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("behaviourRecords.incident.error.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", tenantId]);
    }
    if (search) {
      filters.push(
        [
          "AND",
          [
            ["tenant", "=", tenantId],
            [
              "OR",
              ["title", "ilike", `%${search}%`],
              ["description", "ilike", `%${search}%`],
              ...(isNaN(Number(search)) ? [] : [["point", "=", Number(search)]]),
            ]
          ]
        ]
      );
    }
    return filters;
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    fetchIncidentsData(currentPage, pageSize);
  }, []);

  // Handle search functionality
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Filter sections based on search term
  const filteredIncidents = useMemo(() => {
    if (!search.trim()) {
      return allIncidents;
    }

    const searchLower = search.trim().toLowerCase();

    return allIncidents.filter((incident) => {
      const title = incident.title ? incident.title.toLowerCase() : "";
      const description = incident.description
        ? incident.description.toLowerCase()
        : "";
      const point = incident.point != null ? String(incident.point) : "";
      const isNegative = incident.is_negative
        ? String(incident.is_negative).toLowerCase()
        : "";

      return (
        title.includes(searchLower) ||
        description.includes(searchLower) ||
        point.includes(searchLower) ||
        isNegative.includes(searchLower)
      );
    });
  }, [search, allIncidents]);

  // Calculate paginated data
  const paginatedIncidents = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredIncidents.slice(startIndex, endIndex);
  }, [filteredIncidents, currentPage, pageSize]);

  // Handler for point input change
  const handlePointChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // Remove all characters except digits and minus
    value = value.replace(/[^\d-]/g, "");

    // Set the negativeIncident based on whether value starts with "-"
    if (value.startsWith("-")) {
      setNegativeIncident(true);
    } else {
      setNegativeIncident(false);
    }

    setPoint(value);
  };

  // Handler for negative incident radio change
  // const handleNegativeChange = (val: boolean) => {
  //   setNegativeIncident(val);
  //   if (val) {
  //     if (point && !point.startsWith("-")) {
  //       setPoint(`-${point}`);
  //     }
  //   } else {
  //     if (point.startsWith("-")) {
  //       setPoint(point.substring(1));
  //     }
  //   }
  // };
  // Update the handler function
  const handleNegativeChange = (isChecked: boolean) => {
    setNegativeIncident(isChecked);
    if (isChecked) {
      if (point && !point.startsWith("-")) {
        setPoint(`-${point}`);
      }
    } else {
      if (point.startsWith("-")) {
        setPoint(point.substring(1));
      }
    }
  };

  // Handle form submission for both add and edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedPoint = point;
    const trimmedNegativeIncident = negativeIncident; // boolean, no trim
    const trimmedDescription = description.trim();
    setValidationErrors({});

    // Validate form data using Zod
    const validationResult = incidentSchema.safeParse({
      title: trimmedTitle,
      point: trimmedPoint,
      description: trimmedDescription,
      negativeIncident: trimmedNegativeIncident,
    });
    if (!validationResult.success) {
      // Set validation errors
      const errors: { [key: string]: string } = {};

      validationResult.error.errors.forEach((error) => {
        const path = error.path[0] as string;
        errors[path] = error.message;
      });
      setValidationErrors(errors);
      return;
    }

    // Check for duplicate incident title (case-insensitive)

    const duplicate = allIncidents.some((incident) => {
      // Skip self-comparison when editing
      if (isEditing && incident.id === editingIncident?.id) {
        return false;
      }

      // Safely get incident title with fallback
      const incidentTitle = incident.title?.toLowerCase() || "";
      const currentTitle = trimmedTitle.toLowerCase();

      // Check for duplicate title
      return incidentTitle === currentTitle;
    });

    if (duplicate) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.incident.toast.incidentAlreadyExists")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }

    if (isEditing) {
      // Show save confirmation modal for editing
      // setPendingSectionName(trimmedSectionName);
      setPendingDescription(trimmedDescription);
      setPendingNegativeIncident(trimmedNegativeIncident);
      setPendingPoint(trimmedPoint);
      setPendingTitle(trimmedTitle);
      setSaveModalOpen(true);
    } else {
      // Direct submission for adding new section
      await performSave(title, point, description, negativeIncident);
    }
  };

  const performSave = async (
    titleToSave: string,
    pointToSave: string,
    descriptionToSave: string,
    negativeIncidentToSave: boolean
  ) => {
    setLoading(true);
    try {
      if (isEditing && editingIncident) {
        const updateRes = await EditIncidentDetails(
          editingIncident.id,
          titleToSave,
          pointToSave,
          descriptionToSave,
          negativeIncidentToSave
        );
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("behaviourRecords.incident.toast.updateSuccess")}
            subText={titleToSave}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        const addRes = await addIncident(
          titleToSave,
          pointToSave,
          descriptionToSave,
          negativeIncidentToSave
        );
        toast.custom((toastId) => (
          <Toast
            type="info"
            message={t("behaviourRecords.incident.toast.addSuccess")}
            subText={t("behaviourRecords.incident.created")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }

      // Refresh the data
      await fetchIncidentsData(currentPage, pageSize);
      handleCancelEdit();
    } catch (err) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={
            isEditing ? t("behaviourRecords.incident.toast.updateFailed") : t("behaviourRecords.incident.toast.addFailed")
          }
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const confirmSave = async () => {
    await performSave(
      pendingTitle,
      pendingPoint,
      pendingDescription,
      pendingNegativeIncident
    );
    setAddModalOpen(false);
    setSaveModalOpen(false);
    setTitle("");
    setPoint("");
    setDescription("");
    setNegativeIncident(false);
  };

  const openDeleteModal = (incident: Incident) => {
    setIncidentToDelete(incident);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!incidentToDelete) return;
    setLoading(true);
    try {
      await DeleteIncident(incidentToDelete.id);

      // Refresh the data
      await fetchIncidentsData(currentPage, pageSize);

      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.incident.toast.deleteSuccess")}
          subText={incidentToDelete.title}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch (err) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("behaviourRecords.incident.toast.deleteFailed")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setIncidentToDelete(null);
    }
  };

  const handleEdit = (incident: Incident) => {
    setIsEditing(true);
    setEditingIncident(incident);

    setTitle(incident.title || "");
    setPoint(String(incident.point) || "");
    setDescription(incident.description || "");

    // Determine negativeIncident based on point sign OR is_negative field
    // Pick one source consistently; here's example prioritizing 'point'
    // const isNegativeByPoint = incident.point?.startsWith("-");
    // or if you trust is_negative field better, parse it too:
    let isNegative = false;

    if (incident.point !== undefined) {
      const pointStr = String(incident.point);
      isNegative = pointStr.startsWith("-") || Number(incident.point) < 0;
    }
    if (isNegative) {
      setNegativeIncident(true);
    } else {
      setNegativeIncident(false);
    }

    setOriginalIncidentTitle(incident.title || "");
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingIncident(null);

    setTitle("");
    setPoint("");
    setDescription("");
    setNegativeIncident(false);

    setOriginalIncidentTitle("");
  };

  const columns: Column<Incident>[] = useMemo(() => [
    {
      header: t("behaviourRecords.incident.table.title"),
      accessor: "title",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: t("behaviourRecords.incident.table.point"),
      accessor: "point",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: t("behaviourRecords.incident.table.description"),
      accessor: "description",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
    {
      header: t("behaviourRecords.incident.table.actions"),
      accessor: "actions",
      cell: (value: unknown) => (
        <span className=" w-full block">{String(value)}</span>
      ),
    },
  ], [t]);

  // Convert Section[] to Record<string, unknown>[] for CommonTable
  const tableData = Array.isArray(paginatedIncidents)
    ? paginatedIncidents.map((s) => ({ ...s }))
    : [];

  return (
    <>
      <section className="gap-4 mx-auto rounded-lg mb-4 bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <TbSection size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-normal font-heading leading-none tracking-wide text-gray-800">
                {isEditing ? t("behaviourRecords.incident.header.editTitle") : t("behaviourRecords.incident.header.addTitle")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {isEditing
                  ? t("behaviourRecords.incident.header.editSubtitle")
                  : t("behaviourRecords.incident.header.addSubtitle")}
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col max-w-screen-2xl w-full p-4  gap-4 "
        >
          <div className="flex gap-4">
            <FormField
              label={t("behaviourRecords.incident.form.title")}
              className="flex-2"
              required
            >
              <Input
                placeholder={t("behaviourRecords.incident.form.titlePlaceholder")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {validationErrors.title && (
                <p className="text-red-500 text-sm mt-1">
                  {validationErrors.title}
                </p>
              )}
            </FormField>
            <FormField
              label={t("behaviourRecords.incident.form.point")}
              className="flex-2"
              required
            >
              <Input
                placeholder={t("behaviourRecords.incident.form.pointPlaceholder")}
                value={point}
                onChange={handlePointChange}
              />
              {validationErrors.point && (
                <p className="text-red-500 text-sm mt-1">
                  {validationErrors.point}
                </p>
              )}
            </FormField>
            {/* 
            <FormField
              label={
                isEditing
                  ? "Edit Is This Negative Incident"
                  : "Is This Negative Incident"
              }
              className="flex-1"
              required
            >
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1 cursor-pointer">
                  <RadioButton
                    checked={negativeIncident === true}
                    onChange={() => handleNegativeChange(true)}
                    name="negativeIncident"
                    value="true"
                  />
                  Yes
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <RadioButton
                    checked={negativeIncident === false}
                    onChange={() => handleNegativeChange(false)}
                    name="negativeIncident"
                    value="false"
                  />
                  No
                </label>
              </div>
            </FormField> */}

            <FormField
              label={t("behaviourRecords.incident.form.isNegativeIncident")}
              className="flex-1"
            >
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  id="negativeIncident"
                  checked={negativeIncident}
                  onChange={(e) => handleNegativeChange(e.target.checked)}
                  className="h-4 w-4 text-[#4E99AD] focus:ring-[#4E99AD] border-gray-300 rounded"
                />
                <label
                  htmlFor="negativeIncident"
                  className="text-sm text-gray-700"
                >
                  {t("behaviourRecords.incident.form.negativeIncidentLabel")}
                </label>
              </div>
            </FormField>
          </div>
          <div className="flex gap-4">
            <FormField
              label={t("behaviourRecords.incident.form.description")}
              className="flex-1"
              required
            >
              <Input
                placeholder={t("behaviourRecords.incident.form.descriptionPlaceholder")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {validationErrors.description && (
                <p className="text-red-500 text-sm mt-1">
                  {validationErrors.description}
                </p>
              )}
            </FormField>

            <div className="pt-5 pb-2 flex gap-2">
              {isEditing ? (
                <>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`px-6 py-1.5 h-[100%] rounded ${!loading
                      ? "bg-[#4E99AD] text-white hover:bg-[#4E99AD]/80"
                      : "bg-gray-300 text-gray-500 cursor-not-allowed"
                      }`}
                  >
                    {t("behaviourRecords.incident.form.save")}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={loading}
                    className="px-6 py-1.5 h-[100%] rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {t("behaviourRecords.incident.form.cancel")}
                  </button>
                </>
              ) : (
                <>
                  {actions?.includes("ADD") && (
                    <button
                      type="submit"
                      disabled={loading}
                      className="bg-[#4E99AD] text-white h-[100%] px-6 py-1.5 rounded hover:bg-[#4E99AD]/80"
                    >
                      {t("behaviourRecords.incident.form.add")}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </form>
      </section>
      {/* <section className="gap-4 mx-auto rounded-lg bg-white shadow px-3 py-6 max-w-screen-2xl w-full"> */}
      {loading ? (
        <p>{t("behaviourRecords.incident.loading")}</p>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
          {/* Header */}
            <div className="flex items-center gap-3">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
                <TbSection size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {t("behaviourRecords.incident.table.listTitle")}
                </h2>
                <p className="text-[12.5px] text-gray-400">
                  {t("behaviourRecords.incident.table.listSubtitle")}
                </p>
              </div>
            </div>

            {/* Search + Export */}
            <div className="flex items-center gap-3 mt-3 md:mt-0">
              <Input
                placeholder={t("behaviourRecords.incident.table.searchPlaceholder")}
                value={search}
                onChange={handleSearchChange}
                className="w-64 h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
              />
              <ExportMenu
                model="school.incident_type"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["title", "point", "description"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
                filters={buildExportFilters(search)}
                disabled={loading || filteredIncidents.length === 0}
              />
            </div>
          </div>

          {/* Table */}
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CommonTable
                title={t("behaviourRecords.incident.table.listTitle")}
                data={tableData}
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={filteredIncidents.length}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
                columns={columns.map((col) =>
                  col.accessor === "actions"
                    ? {
                      ...col,
                      cell: (_: unknown, row: Incident) => (
                        <div className="flex items-center gap-4">
                          {actions?.includes("EDIT") && (
                            <button
                              type="button"
                              title={t("common.edit")}
                              className="cursor-pointer"
                              onClick={() => handleEdit(row)}
                            >
                              <RiEdit2Fill
                                size={22}
                                className="text-gray-400 hover:text-lime-600"
                              />
                            </button>
                          )}
                          {actions?.includes("DELETE") && (
                            <button
                              type="button"
                              title={t("common.delete")}
                              className="cursor-pointer"
                              onClick={() => openDeleteModal(row)}
                              disabled={loading}
                            >
                              <RiDeleteBin5Fill
                                size={22}
                                className="text-gray-400 hover:text-red-700"
                              />
                            </button>
                          )}
                        </div>
                      ),
                    }
                    : col
                )}
                loading={loading}
              />
            )}
          </div>
        </div>
      )}

      {/* </section> */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("behaviourRecords.incident.confirm.deleteTitle")}
        message={t("behaviourRecords.incident.confirm.deleteMessage")}
        confirmLabel={t("behaviourRecords.incident.confirm.deleteConfirmLabel")}
        cancelLabel={t("behaviourRecords.incident.confirm.cancelLabel")}
      />
      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("behaviourRecords.incident.confirm.saveTitle")}
        message={t("behaviourRecords.incident.confirm.saveMessage")}
        confirmLabel={t("behaviourRecords.incident.confirm.saveConfirmLabel")}
        cancelLabel={t("behaviourRecords.incident.confirm.cancelLabel")}
      />
    </>
  );
}
