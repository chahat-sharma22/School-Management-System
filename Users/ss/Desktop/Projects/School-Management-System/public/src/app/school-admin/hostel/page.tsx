"use client";
import React, { useEffect, useState, useRef } from "react";
import { fetchHostelOriginal, createHostel, deleteHostel, updateHostel, fetchHostelCount } from "@/lib/api/hostel/hostel";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useSchoolDataStore } from "@/lib/store/schoolDataStore";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import { FaBed } from "react-icons/fa";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useHostelForm } from "./hostelValidations";
import { useTranslation } from "react-i18next";
import { getCurrentTenantId } from "@/lib/utils";

type HostelType = "boys" | "girls" | "mixed" | "";

type Hostel = {
  id: number;
  name: string;
  address: string;
  description: string;
  type: HostelType;
  intake: number;
  active: boolean;
  tenant: { id: number };
};

const HostelPage = () => {
  const { t } = useTranslation();
  const { fetchAll } = useSchoolDataStore();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [hostelName, setHostelName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<HostelType>("");
  const [intake, setIntake] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingHostel, setEditingHostel] = useState<Hostel | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteHostelId, setDeleteHostelId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setErrorState] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);

  const existingHostels = hostels
    .filter((hostel) => !isEditing || hostel.id !== editingHostel?.id)
    .map((hostel) => ({
      id: hostel.id,
      name: hostel.name,
      type: hostel.type,
      address: hostel.address,
      intake: hostel.intake,
    }));

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useHostelForm(existingHostels);

  const buildExportFilters = (searchQuery = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;  
  
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
  
    if (searchQuery) {
      filters.push(
       ["AND",
        ["active", "=", true],
        [
          "OR",
          ["name", "ilike", `%${searchQuery}%`],
          ["address", "ilike", `%${searchQuery}%`],
          ["description", "ilike", `%${searchQuery}%`],
          ["type", "ilike", `%${searchQuery}%`],
          ...(isNaN(Number(searchQuery)) ? [] : [["intake", "=", Number(searchQuery)]]),
        ]]
      );
    }
  
    return filters;
  };
  

  const fetchHostelsData = async (page = 1, size = 10, searchQuery = ""): Promise<void> => {
    setLoading(true);
    setErrorState(null);

    try {
      const offset = (page - 1) * size;
      const filters = searchQuery
        ? [
          "AND",
          ["active", "=", true],
          [
            "OR",
            ["name", "ilike", `%${searchQuery}%`],
            ["address", "ilike", `%${searchQuery}%`],
            ["description", "ilike", `%${searchQuery}%`],
            ["type", "ilike", `%${searchQuery}%`],
            ...(isNaN(Number(searchQuery)) ? [] : [["intake", "=", Number(searchQuery)]]),
          ],
        ]
        : [];
      // Call count + data in parallel
      const [countRes, dataRes] = await Promise.all([
        fetchHostelCount(filters),
        fetchHostelOriginal(offset, size, filters),
      ]);

      let records: Hostel[] = [];
      let total = 0;

      // Handle count response
      if (typeof countRes === "number") {
        total = countRes;
      } else if (countRes?.result) {
        total = countRes.result;
      }

      // Handle records response
      if (Array.isArray(dataRes)) {
        records = dataRes;
      } else if (dataRes?.result && Array.isArray(dataRes.result)) {
        records = dataRes.result;
      } else if (dataRes?.result?.records) {
        records = dataRes.result.records;
      }

      setHostels(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);

      } catch (e) {
      setErrorState(e instanceof Error ? e.message : t("hostel.errors.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };


  const refreshData = async () => {
    try {
      await fetchAll();
      await fetchHostelsData(currentPage, pageSize);
      setRefreshKey((prev) => prev + 1);
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error("Failed to refresh data:", error);
    }
  };

  useEffect(() => {
    async function fetchHostels() {
      try {
        await fetchAll();
        await fetchHostelsData(currentPage, pageSize);
      } catch (error) {
        console.error("Failed to fetch hostels", error);
      } finally {
        setInitialLoading(false); // initial fetch done
      }
    }
    fetchHostels();
  }, [fetchAll]);

  useEffect(() => {
    setValue("name", hostelName);
  }, [hostelName, setValue]);

  useEffect(() => {
    setValue("address", address);
  }, [address, setValue]);

  useEffect(() => {
    setValue("description", description);
  }, [description, setValue]);

  useEffect(() => {
    setValue("type", type);
  }, [type, setValue]);

  useEffect(() => {
    setValue("intake", intake);
  }, [intake, setValue]);

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      // Validate type
      const validType = ["boys", "girls", "mixed"].includes(data.type)
        ? (data.type as HostelType)
        : undefined;
      if (!validType) {
        throw new Error(t("hostel.errors.invalidType"));
      }

      // Validate intake
      const intakeValue = parseInt(data.intake, 10);
      if (isNaN(intakeValue)) {
        throw new Error(t("hostel.errors.invalidIntake"));
      }

      await createHostel({
        name: data.name,
        type: validType,
        address: data.address,
        intake: intakeValue,
        description: data.description || "",
      });

      await refreshData();
      setHostelName("");
      setAddress("");
      setDescription("");
      setType("");
      setIntake(0);
      reset();

      toast.custom((toastId) => (
        <Toast
          type="info"
          message={t("hostel.toast.created")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch (error) {
      console.error("Failed to create hostel:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHostel = handleSubmit(
    async (data) => {
      await onSubmit(data);
    },
    (formErrors) => {
      console.log("Form validation errors:", formErrors);
      const errorMessage =
        formErrors.name?.message ||
        formErrors.type?.message ||
        formErrors.address?.message ||
        formErrors.intake?.message ||
        t("hostel.errors.checkFields");
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("hostel.toast.createFailed")}
          subText={errorMessage}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    fetchHostelsData(1, pageSize, value);
  };



  const openEditMode = (hostel: Hostel) => {
    setIsEditing(true);
    setEditingHostel(hostel);
    setHostelName(hostel.name);
    setAddress(hostel.address);
    setDescription(hostel.description);
    setType(hostel.type);
    setIntake(hostel.intake);
    reset({
      name: hostel.name,
      description: hostel.description,
    });
  };

  const handleEditSave = async (data: any) => {
    if (!editingHostel) return;
    setLoading(true);
    try {
      // Validate type
      const validType = ["boys", "girls", "mixed"].includes(data.type)
        ? (data.type as HostelType)
        : undefined;
      if (!validType) {
        throw new Error(t("hostel.errors.invalidType"));
      }

      // Validate intake
      const intakeValue = parseInt(data.intake, 10);
      if (isNaN(intakeValue)) {
        throw new Error(t("hostel.errors.invalidIntake"));
      }

      await updateHostel({
        id: editingHostel.id,
        name: data.name,
        type: validType,
        address: data.address,
        intake: intakeValue,
        description: data.description || "",
      });

      await refreshData();
      setIsEditing(false);
      setEditingHostel(null);
      setHostelName("");
      setAddress("");
      setDescription("");
      setType("");
      setIntake(0);
      reset();

      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("hostel.toast.updated")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch (error) {
      console.error("Error updating hostel:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSaveWrapper = handleSubmit(
    async (data) => {
      setPendingEditData(data);
      setSaveModalOpen(true);
    },
    (formErrors) => {
      console.log("Form validation errors in edit:", formErrors);
      const errorMessage =
        formErrors.name?.message ||
        formErrors.type?.message ||
        formErrors.address?.message ||
        formErrors.intake?.message ||
        t("hostel.errors.checkFields");
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("hostel.toast.formErrors")}
          subText={errorMessage}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    }
  );

  const confirmSave = async () => {
    if (pendingEditData) {
      await handleEditSave(pendingEditData);
    }
    setSaveModalOpen(false);
    setPendingEditData(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingHostel(null);
    setHostelName("");
    setAddress("");
    setDescription("");
    setType("");
    setIntake(0);
    reset();
  };

  const openDeleteModal = (id: number) => {
    setDeleteHostelId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteHostelId) return;
    setLoading(true);
    try {
      await deleteHostel(deleteHostelId);
      await refreshData();
      setDeleteModalOpen(false);
      setDeleteHostelId(null);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("hostel.toast.deleted")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch (error) {
      console.error("Failed to delete hostel:", error);
      const msg = error instanceof Error ? error.message : String(error);
      if (
        msg.toLowerCase().includes("foreign key") ||
        msg.toLowerCase().includes("reference") ||
        msg.toLowerCase().includes("constraint")
      ) {
        toast.custom((toastId) => (
          <Toast
            type="warning"
            message={t("hostel.toast.cannotDelete")}
            subText={t("hostel.toast.removeReferences")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("hostel.toast.deleteFailed")}
            subText={msg}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<Hostel>[] = [
    { header: t("hostel.table.name"), accessor: "name", cell: (v) => String(v ?? "") },
    {
      header: t("hostel.table.address"),
      accessor: "address",
      cell: (v) => String(v ?? ""),
    },
    { header: t("hostel.table.description"), accessor: "description", cell: (v) => String(v ?? "") },
    { header: t("hostel.table.type"), accessor: "type", cell: (v) => {
      const typeValue = String(v ?? "");
      if (typeValue === "boys") return t("hostel.types.boys");
      if (typeValue === "girls") return t("hostel.types.girls");
      if (typeValue === "mixed") return t("hostel.types.mixed");
      return typeValue;
    }},
    {
      header: t("hostel.table.intake"),
      accessor: "intake",
      cell: (v) => String(v ?? ""),
    },
    {
      header: t("hostel.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: Hostel) => (
        <div className="flex items-center gap-4">
          <button
            type="button"
            title={t("hostel.table.edit")}
            className="cursor-pointer"
            onClick={() => openEditMode(row)}
          >
            <RiEdit2Fill
              size={22}
              className="text-gray-400 hover:text-lime-600"
            />
          </button>
          <button
            type="button"
            title={t("hostel.table.delete")}
            className="cursor-pointer"
            onClick={() => openDeleteModal(row.id)}
          >
            <RiDeleteBin5Fill
              size={22}
              className="text-gray-400 hover:text-red-700"
            />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center">
          <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
            <FaBed size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
              {isEditing ? t("hostel.form.editTitle") : t("hostel.form.addTitle")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {isEditing && editingHostel ? (
                <>
                  {t("hostel.form.editingSubtitle")}:{" "}
                  <span className="font-normal underline underline-offset-4 text-xs text-[#4E99AD]">
                    {editingHostel.name}
                  </span>
                </>
              ) : (
                t("hostel.form.addSubtitle")
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label={t("hostel.form.name")} required>
            <Input
              {...register("name")}
              type="text"
              value={hostelName}
              onChange={(e) => setHostelName(e.target.value)}
              placeholder={t("hostel.form.namePlaceholder")}
              className="mb-2"
            />
            {errors.name?.message && (
              <div className="text-red-500 text-xs mt-1">
                {errors.name.message}
              </div>
            )}
          </FormField>
          <FormInput
            required
            type="select"
            name="type"
            options={[
              { label: t("hostel.types.boys"), value: "boys" },
              { label: t("hostel.types.girls"), value: "girls" },
              { label: t("hostel.types.mixed"), value: "mixed" },
            ]}
            placeholder={t("hostel.form.selectType")}
            label={t("hostel.form.type")}
            value={type ?? ""}
            onChange={(value) => setType(value as HostelType)}
          />


          <FormField label={t("hostel.form.address")}>
            <Input
              {...register("address")}
              type="text"
              className="mb-2"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t("hostel.form.addressPlaceholder")}
            />
            {errors.address?.message && (
              <div className="text-red-500 text-xs mt-1">
                {errors.address.message}
              </div>
            )}
          </FormField>
          <FormField label={t("hostel.form.intake")}>
            <Input
              {...register("intake")}
              type="number"
              className="mb-2"
              value={intake ?? ""}
              onChange={(e) => {
                const value = parseInt(e.target.value, 10);
                setIntake(isNaN(value) || value < 0 ? 0 : value);
              }}
              placeholder={t("hostel.form.intakePlaceholder")}
            />
            {errors.intake?.message && (
              <div className="text-red-500 text-xs mt-1">
                {errors.intake.message}
              </div>
            )}
          </FormField>
          <FormField label={t("hostel.form.description")}>
            <Input
              {...register("description")}
              type="text"
              className="mb-2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("hostel.form.descriptionPlaceholder")}
            />
            {errors.description?.message && (
              <div className="text-red-500 text-xs mt-1">
                {errors.description.message}
              </div>
            )}
          </FormField>
        </div>
        <div className="flex items-center justify-start">
          <button
            className={`bg-[#4E99AD] flex justify-end text-white px-4 py-1.5 rounded ${loading ? "opacity-60" : ""
              }`}
            onClick={isEditing ? handleEditSaveWrapper : handleAddHostel}
            disabled={loading}
            type="button"
          >
            {loading ? t("hostel.form.processing") : isEditing ? t("hostel.form.save") : t("hostel.form.addButton")}
          </button>
          {isEditing && (
            <button
              className="ml-4 bg-gray-200 text-gray-700 px-4 py-1.5 rounded"
              onClick={handleCancelEdit}
              disabled={loading}
              type="button"
            >
              {t("hostel.form.cancel")}
            </button>
          )}
        </div>
      </section>

<section className="mt-4 max-w-screen-2xl w-full" key={refreshKey}>
  {!initialLoading ? (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
        {/* Left: Icon + Title + Subtitle */}
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
            <FaBed size={26} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{t("hostel.list.title")}</h2>
            <p className="text-[12.5px] text-gray-400">{t("hostel.list.subtitle")}</p>
          </div>
        </div>

        {/* Right: Search + Export */}
        <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
          <Input
            placeholder={t("hostel.list.searchPlaceholder")}
            value={search}
            onChange={handleSearchChange}
            className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
          />
          <ExportMenu
            model="school.hostel"
            userId={Number(localStorage.getItem('userId')) || 1}
            fields={["name", "type", "address", "description", "intake"]}
            fileName="hostels"
            options={["csv", "excel", "pdf", "print"]}
            tableRef={tableRef}
            filters={buildExportFilters(search)}
            disabled={loading || totalItems === 0}
          />
        </div>
      </div>

      {/* Table */}
      <div ref={tableRef} className="table-print-container">
        <CommonTable
          columns={columns}
          data={hostels}
          loading={loading}
          loadingText={t("hostel.list.loading")}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={(page) => fetchHostelsData(page, pageSize)}
          onPageSizeChange={(size) => fetchHostelsData(1, size)}
          key={`table-${refreshKey}`}
        />
      </div>
    </div>
  ) : (
    <div className="text-gray-500 text-center py-10">{t("hostel.list.loading")}</div>
  )}
</section>


      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("hostel.confirm.deleteTitle")}
        message={t("hostel.confirm.deleteMessage")}
        confirmLabel={t("hostel.confirm.deleteConfirm")}
        cancelLabel={t("hostel.confirm.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("hostel.confirm.saveTitle")}
        message={t("hostel.confirm.saveMessage", { name: pendingEditData?.name || editingHostel?.name })}
        confirmLabel={t("hostel.confirm.saveConfirm")}
        cancelLabel={t("hostel.confirm.cancel")}
      />
    </>
  );
};

export default HostelPage;