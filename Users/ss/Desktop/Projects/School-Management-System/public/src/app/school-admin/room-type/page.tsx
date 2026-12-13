"use client";
import React, { useEffect, useState, useRef } from "react";
import {
  createRoomType,
  fetchRoomType,
  fetchRoomTypeCount,
  deleteRoomType,
  updateRoomType,
} from "@/lib/api/hostel/roomType";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useSchoolDataStore } from "@/lib/store/schoolDataStore";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { FaBed } from "react-icons/fa";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useRoomTypeForm } from "./roomTypeValidation";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getCurrentTenantId } from "@/lib/utils";

type RoomType = {
  id: number;
  name: string;
  description: string;
};

const RoomTypePage = () => {
  const { t } = useTranslation();
  const { fetchAll } = useSchoolDataStore();
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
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

  const existingRoomTypes = roomTypes
    .filter((r) => !isEditing || r.id !== editingRoomType?.id)
    .map((r) => ({ id: r.id, name: r.name }));

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useRoomTypeForm(existingRoomTypes);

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
            ["description", "ilike", `%${searchQuery}%`],
          ],
        ]
      );
    }
  
    return filters;
  };

  const fetchRoomTypesData = async (page = 1, size = 10, searchQuery = ""): Promise<void> => {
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
            ["description", "ilike", `%${searchQuery}%`],
          ],
        ]
        : [];
      const [countRes, dataRes] = await Promise.all([
        fetchRoomTypeCount(filters),
        fetchRoomType(offset, size, filters),
      ]);

      let records: RoomType[] = [];
      let total = 0;

      if (typeof countRes === "number") total = countRes;
      else if (countRes?.result) total = countRes.result;

      if (Array.isArray(dataRes)) records = dataRes;
      else if (dataRes?.result && Array.isArray(dataRes.result)) records = dataRes.result;
      else if (dataRes?.result?.records) records = dataRes.result.records;

      setRoomTypes(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (e) {
      setErrorState(e instanceof Error ? e.message : t("roomType.errors.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      await fetchAll();
      await fetchRoomTypesData(currentPage, pageSize);
      setRefreshKey((prev) => prev + 1);
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error("Failed to refresh data:", error);
    }
  };

  useEffect(() => {
    async function fetchData() {
      try {
        await fetchAll();
        await fetchRoomTypesData(currentPage, pageSize);
      } catch (error) {
        console.error("Failed to fetch room types", error);
      } finally {
        setInitialLoading(false); // initial fetch done
      }
    }
    fetchData();
  }, [fetchAll]);

  useEffect(() => setValue("name", name), [name, setValue]);
  useEffect(() => setValue("description", description), [description, setValue]);

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      await createRoomType({
        name: data.name,
        description: data.description || "",
      });
      await refreshData();
      setName("");
      setDescription("");
      reset();
      toast.custom((toastId) => (
        <Toast
          type="info"
          message={t("roomType.toast.created")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } catch (error) {
      console.error("Failed to create room type:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = handleSubmit(onSubmit, (formErrors) => {
    const errorMessage = formErrors.name?.message || t("roomType.errors.checkFields");
    toast.custom((toastId) => (
      <Toast
        type="error"
        message={t("roomType.toast.createFailed")}
        subText={errorMessage}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    fetchRoomTypesData(1, pageSize, value);
  };
  const openEditMode = (roomType: RoomType) => {
    setIsEditing(true);
    setEditingRoomType(roomType);
    setName(roomType.name);
    setDescription(roomType.description);
    reset({
      name: roomType.name,
      description: roomType.description,
    });
  };

  const handleEditSave = async (data: any) => {
    if (!editingRoomType) return;
    setLoading(true);
    try {
      await updateRoomType({
        id: editingRoomType.id,
        name: data.name,
        description: data.description || "",
      });
      await refreshData();
      setIsEditing(false);
      setEditingRoomType(null);
      setName("");
      setDescription("");
      reset();
      toast.custom((toastId) => (
        <Toast type="success" message={t("roomType.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    } catch (error) {
      console.error("Error updating room type:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSaveWrapper = handleSubmit(
    (data) => {
      setPendingEditData(data);
      setSaveModalOpen(true);
    },
    (formErrors) => {
      const errorMessage = formErrors.name?.message || t("roomType.errors.checkFields");
      toast.custom((toastId) => (
        <Toast type="error" message={t("roomType.toast.formErrors")} subText={errorMessage} onClose={() => toast.dismiss(toastId.id)} />
      ));
    }
  );

  const confirmSave = async () => {
    if (pendingEditData) await handleEditSave(pendingEditData);
    setSaveModalOpen(false);
    setPendingEditData(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingRoomType(null);
    setName("");
    setDescription("");
    reset();
  };

  const openDeleteModal = (id: number) => {
    setDeleteId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setLoading(true);
    try {
      await deleteRoomType(deleteId);
      await refreshData();
      setDeleteModalOpen(false);
      setDeleteId(null);
      toast.custom((toastId) => (
        <Toast type="error" message={t("roomType.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />
      ));
    } catch (error) {
      console.error("Failed to delete room type:", error);
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<RoomType>[] = [
    { header: t("roomType.table.name"), accessor: "name", cell: (v) => String(v ?? "") },
    { header: t("roomType.table.description"), accessor: "description", cell: (v) => String(v ?? "") },
    {
      header: t("roomType.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: RoomType) => (
        <div className="flex items-center gap-4">
          <button type="button" title={t("roomType.table.edit")} onClick={() => openEditMode(row)}>
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button type="button" title={t("roomType.table.delete")} onClick={() => openDeleteModal(row.id)}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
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
            <h2 className="text-2xl font-medium text-gray-800">
              {isEditing ? t("roomType.form.editTitle") : t("roomType.form.addTitle")}
            </h2>
            <div className="text-sm text-gray-400 mt-1.5">
              {isEditing && editingRoomType ? (
                <>{t("roomType.form.editingSubtitle")}: <span className="underline text-blue">{editingRoomType.name}</span></>
              ) : (
                t("roomType.form.addSubtitle")
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <FormField label={t("roomType.form.name")} required>
            <Input
              {...register("name")}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("roomType.form.namePlaceholder")}
              className="mb-2"
            />
            {errors.name?.message && <div className="text-red-500 text-xs">{errors.name.message}</div>}
          </FormField>

          <FormField label={t("roomType.form.description")}>
            <Input
              {...register("description")}
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("roomType.form.descriptionPlaceholder")}
              className="mb-2"
            />
          </FormField>
        </div>

        <div className="flex items-center justify-start">
          <button
            className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded ${loading ? "opacity-60" : ""}`}
            onClick={isEditing ? handleEditSaveWrapper : handleAdd}
            disabled={loading}
            type="button"
          >
            {loading ? t("roomType.form.processing") : isEditing ? t("roomType.form.save") : t("roomType.form.addButton")}
          </button>
          {isEditing && (
            <button
              className="ml-4 bg-gray-200 text-gray-700 px-4 py-1.5 rounded"
              onClick={handleCancelEdit}
              disabled={loading}
              type="button"
            >
              {t("roomType.form.cancel")}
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
            <h2 className="text-lg font-semibold text-gray-900">{t("roomType.list.title")}</h2>
            <p className="text-[12.5px] text-gray-400">{t("roomType.list.subtitle")}</p>
          </div>
        </div>

        {/* Right: Search + Export */}
        <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
          <Input
            placeholder={t("roomType.list.searchPlaceholder")}
            value={search}
            onChange={handleSearchChange}
            className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
          />
          <ExportMenu
            model="school.hostel.room.type"
            userId={Number(localStorage.getItem("userId")) || 1}
            fields={["name", "description"]}
            fileName="room_type"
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
          data={roomTypes}
          loading={loading}
          loadingText={t("roomType.list.loading")}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={(page) => fetchRoomTypesData(page, pageSize)}
          onPageSizeChange={(size) => fetchRoomTypesData(1, size)}
        />
      </div>
    </div>
  ) : (
    <div className="text-gray-500 text-center py-10">{t("roomType.list.loading")}</div>
  )}
</section>



      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("roomType.confirm.deleteTitle")}
        message={t("roomType.confirm.deleteMessage")}
        confirmLabel={t("roomType.confirm.deleteConfirm")}
        cancelLabel={t("roomType.confirm.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("roomType.confirm.saveTitle")}
        message={t("roomType.confirm.saveMessage", { name: pendingEditData?.name || editingRoomType?.name })}
        confirmLabel={t("roomType.confirm.saveConfirm")}
        cancelLabel={t("roomType.confirm.cancel")}
      />
    </>
  );
};

export default RoomTypePage;
