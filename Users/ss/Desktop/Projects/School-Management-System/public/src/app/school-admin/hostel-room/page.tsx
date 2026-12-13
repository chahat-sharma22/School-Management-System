"use client";
import React, { useEffect, useState, useRef } from "react";
import {
  createHostelRoom,
  fetchHostelRoom,
  fetchHostelRoomCount,
  deleteHostelRoom,
  updateHostelRoom,
  fetchHostelOriginal,
  fetchRoomType
} from "@/lib/api/hostel/hostel-room";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import FormInput from "@/shared/core/FormInput";
import { FaBed } from "react-icons/fa";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useForm, SubmitHandler } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import ExportMenu from "@/components/ui/ExportMenu";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
 import { getCurrentTenantId } from "@/lib/utils";
 import { useTranslation } from "react-i18next";

type HostelRoom = {
  id: number;
  hostel: { id: number; name: string };
  room_no: string;
  room_type: { id: number; name: string };
  no_of_bed: number;
  cost_per_bed: number;
  description: string;
  active: boolean;
  hostel_name?: string;
  room_type_name?: string;
  cost_bed?: number;
};

type RawHostelRoom = HostelRoom & {
  ["hostel."]?: { id: number; name: string };
  ["room_type."]?: { id: number; name: string };
  cost_bed?: number;
};

const HostelRoomPage = () => {
  const { t } = useTranslation();
  const [rooms, setRooms] = useState<HostelRoom[]>([]);
  const [hostels, setHostels] = useState<{ id: number; name: string }[]>([]);
  const [roomTypes, setRoomTypes] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingRoom, setEditingRoom] = useState<HostelRoom | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteRoomId, setDeleteRoomId] = useState<number | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingEditData, setPendingEditData] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [initialLoading, setInitialLoading] = useState(true);
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const tableRef = useRef<HTMLDivElement>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const actions = getModuleActions("Hostel", "Hostel Rooms");

  // Fetch hostels and room types
  useEffect(() => {
    const fetchData = async () => {
      try {
        const hostelsRes = await fetchHostelOriginal();
        const roomTypesRes = await fetchRoomType();
        setHostels(hostelsRes || []);
        setRoomTypes(roomTypesRes || []);
      } catch (error) {
        console.error("Failed to fetch hostels or room types", error);
      }
    };
    fetchData();
  }, []);

  // Form validation
  const schema = yup.object().shape({
    hostel: yup.number().required(t("hostelRoom.form.validation.hostelRequired")).min(1, t("hostelRoom.form.validation.hostelRequired")),
    room_no: yup.string().required(t("hostelRoom.form.validation.roomNoRequired")),
    room_type: yup.number().required(t("hostelRoom.form.validation.roomTypeRequired")).min(1, t("hostelRoom.form.validation.roomTypeRequired")),
    no_of_bed: yup.number().required(t("hostelRoom.form.validation.capacityRequired")).min(1, t("hostelRoom.form.validation.capacityMin")),
    cost_per_bed: yup.number().required(t("hostelRoom.form.validation.costPerBedRequired")).min(1, t("hostelRoom.form.validation.costPerBedMin")),
    description: yup.string(),
  });

  const { register, handleSubmit, setValue, reset, getValues, trigger, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      hostel: 0,
      room_no: "",
      room_type: 0,
      no_of_bed: 0,
      cost_per_bed: 0,
      description: "",
    },
  });


  const buildExportFilters = (searchQuery = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (searchQuery) {
      filters.push(
        [
          "AND",
          ["active", "=", true],
          [
            "OR",
            ["room_no", "ilike", `%${searchQuery}%`],
            ["description", "ilike", `%${searchQuery}%`],
            ["hostel", "ilike", `%${searchQuery}%`],
            ["room_type", "ilike", `%${searchQuery}%`],
            ...(isNaN(Number(searchQuery)) ? [] : [["cost_per_bed", "=", Number(searchQuery)]]),
          ],
        ]
      );
    }

    return filters;
  };

  const fetchRoomsData = async (page = 1, size = 10, searchQuery = "") => {
    setLoading(true);
    try {
      const offset = (page - 1) * size;
      const filters = searchQuery
        ? [
          "AND",
          ["active", "=", true],
          [
            "OR",
            ["room_no", "ilike", `%${searchQuery}%`],
            ["description", "ilike", `%${searchQuery}%`],
            ["hostel", "ilike", `%${searchQuery}%`],
            ["room_type", "ilike", `%${searchQuery}%`],
            ...(isNaN(Number(searchQuery)) ? [] : [["cost_per_bed", "=", Number(searchQuery)]]),
          ],
        ]
        : [];

      const [countRes, dataRes] = await Promise.all([
        fetchHostelRoomCount(filters),
        fetchHostelRoom(offset, size, filters),
      ]);

      let records: any[] = [];
      let total = 0;

      if (typeof countRes === "number") total = countRes;
      else if (countRes?.result) total = countRes.result;

      if (Array.isArray(dataRes)) records = dataRes;
      else if (dataRes?.result && Array.isArray(dataRes.result)) records = dataRes.result;
      else if (dataRes?.result?.records) records = dataRes.result.records;

      const normalizedRooms: HostelRoom[] = records.map((room: any) => ({
        ...room,
        hostel_name: room.hostel?.name ?? room["hostel."]?.name ?? "",
        room_type_name: room.room_type?.name ?? room["room_type."]?.name ?? "",
        cost_bed: `${currencySymbol} ${room.cost_per_bed?.decimal ?? room.cost_per_bed}`,
      }));

      setRooms(normalizedRooms);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (error) {
      console.error("Failed to fetch rooms:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomsData(currentPage, pageSize);
  }, []);

  const onSubmit: SubmitHandler<any> = async (data) => {
    setLoading(true);
    try {
      if (isEditing && editingRoom) {
        setPendingEditData({ id: editingRoom.id, ...data });
        setSaveModalOpen(true);
      } else {
        await createHostelRoom(data);
        toast.custom((toastId) => <Toast type="info" message={t("hostelRoom.toast.created")} onClose={() => toast.dismiss(toastId.id)} />);
        reset();
        fetchRoomsData(currentPage, pageSize);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const confirmSave = async () => {
    if (!pendingEditData) return;
    setLoading(true);
    try {
      await updateHostelRoom(pendingEditData);
      toast.custom((toastId) => <Toast type="success" message={t("hostelRoom.toast.updated")} onClose={() => toast.dismiss(toastId.id)} />);
      reset();
      reset({
        hostel: 0,
        room_no: "",
        room_type: 0,
        no_of_bed: 0,
        cost_per_bed: 0,
        description: "",
      });
      setIsEditing(false);
      setEditingRoom(null);
      setPendingEditData(null);
      fetchRoomsData(currentPage, pageSize);
    } catch (error) {
    } finally {
      setLoading(false);
      setSaveModalOpen(false);
    }
  };

  const openEditMode = (room: RawHostelRoom) => {
    setIsEditing(true);
    setEditingRoom(room);
    const hostelId = room.hostel?.id ?? room["hostel."]?.id ?? 0;
    const roomTypeId = room.room_type?.id ?? room["room_type."]?.id ?? 0;
    const costPerBed = room.cost_bed ? Number(room.cost_bed) : 0;

    setValue("hostel", hostelId);
    setValue("room_no", room.room_no);
    setValue("room_type", roomTypeId);
    setValue("no_of_bed", room.no_of_bed);
    setValue("cost_per_bed", costPerBed);
    setValue("description", room.description);
    reset({
      hostel: hostelId,
      room_no: room.room_no,
      room_type: roomTypeId,
      no_of_bed: room.no_of_bed,
      cost_per_bed: costPerBed
    });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditingRoom(null);
    reset({
      hostel: 0,
      room_no: "",
      room_type: 0,
      no_of_bed: 0,
      cost_per_bed: 0,
      description: "",
    });
  };

  const openDeleteModal = (id: number) => {
    setDeleteRoomId(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteRoomId) return;
    setLoading(true);
    try {
      await deleteHostelRoom(deleteRoomId);
      toast.custom((toastId) => <Toast type="error" message={t("hostelRoom.toast.deleted")} onClose={() => toast.dismiss(toastId.id)} />);
      fetchRoomsData(currentPage, pageSize);
    } catch (error) {
      console.error("Failed to delete room:", error);
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteRoomId(null);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    fetchRoomsData(1, pageSize, value);
  };

  const columns: Column<HostelRoom>[] = [
    { header: t("hostelRoom.table.hostel"), accessor: "hostel_name", cell: (v) => String(v ?? "") },
    { header: t("hostelRoom.table.roomNo"), accessor: "room_no", cell: (v) => String(v ?? "") },
    { header: t("hostelRoom.table.roomType"), accessor: "room_type_name", cell: (v) => String(v ?? "") },
    { header: t("hostelRoom.table.capacity"), accessor: "no_of_bed", cell: (v) => String(v ?? "") },
    { header: t("hostelRoom.table.costPerBed"), accessor: "cost_bed", cell: (v) => String(v ?? "") },
    { header: t("hostelRoom.table.description"), accessor: "description", cell: (v) => String(v ?? "") },
    {
      header: t("hostelRoom.table.actions"),
      accessor: "actions",
      cell: (_: unknown, row: HostelRoom) => (
        <div className="flex items-center gap-4">
          {actions?.includes("EDIT") && <button onClick={() => openEditMode(row)}>
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>}
          {actions?.includes("DELETE") && <button onClick={() => openDeleteModal(row.id)}>
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>}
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
              {isEditing ? t("hostelRoom.form.editTitle") : t("hostelRoom.form.addTitle")}
            </h2>
            <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
              {isEditing && editingRoom ? (
                <>{t("hostelRoom.form.editingSubtitle")}: <span className="font-normal underline underline-offset-4 text-xs text-[#4E99AD]">{editingRoom.room_no}</span></>
              ) : t("hostelRoom.form.addSubtitle")}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label={t("hostelRoom.form.hostel")} required>
            <FormInput
              type="select"
              name="hostel"
              options={[
                { label: t("hostelRoom.form.selectHostel"), value: "0" },
                ...hostels.map((h) => ({ label: h.name, value: String(h.id) })),
              ]}
              value={getValues("hostel") ?? "0"}
              onChange={(value) => {
                setValue("hostel", Number(value), { shouldValidate: true });
                trigger("hostel");
              }}
            />
            {errors.hostel && (
              <p className="text-red-500 text-xs mt-1">{errors.hostel.message}</p>
            )}
          </FormField>



          {/* Room No */}
          <FormField label={t("hostelRoom.form.roomNo")} required>
            <Input {...register("room_no")} />
            {errors.room_no && <div className="text-red-500 text-xs mt-1">{errors.room_no.message}</div>}
          </FormField>

          {/* Room Type Select */}
          <FormField label={t("hostelRoom.form.roomType")} required>
            <FormInput
              type="select"
              name="room_type"
              options={[
                { label: t("hostelRoom.form.selectRoomType"), value: "0" },
                ...roomTypes.map((rt) => ({ label: rt.name, value: String(rt.id) })),
              ]}
              value={getValues("room_type") ?? "0"}
              onChange={(value) => {
                setValue("room_type", Number(value), { shouldValidate: true });
                trigger("room_type");
              }}
            />
            {errors.room_type && (
              <p className="text-red-500 text-xs mt-1">{errors.room_type.message}</p>
            )}

          </FormField>
          {/* Other fields */}
          <FormField label={t("hostelRoom.form.capacity")} required>
            <Input type="number" {...register("no_of_bed")} />
            {errors.no_of_bed && <div className="text-red-500 text-xs mt-1">{errors.no_of_bed.message}</div>}
          </FormField>
          <FormField label={`${t("hostelRoom.form.costPerBed")} (${currencySymbol})`} required>
            <Input type="number" {...register("cost_per_bed")} />
            {errors.cost_per_bed && <div className="text-red-500 text-xs mt-1">{errors.cost_per_bed.message}</div>}
          </FormField>
          <FormField label={t("hostelRoom.form.description")}>
            <Input {...register("description")} />
          </FormField>
        </div>

        <div className="flex items-center justify-start mt-4">
          <button className={`bg-[#4E99AD] text-white px-4 py-1.5 rounded ${loading ? "opacity-60" : ""}`} onClick={handleSubmit(onSubmit)} disabled={loading} type="button">
            {loading ? t("hostelRoom.form.processing") : isEditing ? t("hostelRoom.form.save") : t("hostelRoom.form.addButton")}
          </button>
          {isEditing && (
            <button className="ml-4 bg-gray-200 text-gray-700 px-4 py-1.5 rounded" onClick={handleCancelEdit} disabled={loading} type="button">
              {t("hostelRoom.form.cancel")}
            </button>
          )}
        </div>
      </section>

<section className="mt-4 max-w-screen-2xl w-full">
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    {/* Header */}
    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
      {/* Left: Icon + Title + Subtitle */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 text-[#4E99AD] rounded-full p-3">
          <FaBed size={26} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{t("hostelRoom.list.title")}</h2>
          <p className="text-[12.5px] text-gray-400">
            {t("hostelRoom.list.subtitle")}
          </p>
        </div>
      </div>

      {/* Right: Search + Export */}
      <div className="flex items-center gap-3 mt-3 md:mt-0 w-full md:w-auto max-w-md">
        <Input
          placeholder={t("hostelRoom.list.searchPlaceholder")}
          value={search}
          onChange={handleSearchChange}
          className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal"
        />
        <ExportMenu
          model="school.hostel_room"
          userId={Number(localStorage.getItem('userId')) || 1}
          fields={[
            "hostel.name",
            "room_no",
            "description",
            "no_of_bed",
            "cost_per_bed",
            "room_type.name",
          ]}
          fileName="hostel_room"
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
        data={rooms}
        loading={loading}
        loadingText={t("hostelRoom.list.loading")}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={(page) => fetchRoomsData(page, pageSize, search)}
        onPageSizeChange={(size) => fetchRoomsData(1, size, search)}
      />
    </div>
  </div>
</section>


      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("hostelRoom.confirm.deleteTitle")}
        message={t("hostelRoom.confirm.deleteMessage")}
        confirmLabel={t("hostelRoom.confirm.deleteConfirm")}
        cancelLabel={t("hostelRoom.confirm.cancel")}
        type="delete"
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title={t("hostelRoom.confirm.saveTitle")}
        message={t("hostelRoom.confirm.saveMessage", { roomNo: pendingEditData?.room_no || editingRoom?.room_no })}
        confirmLabel={t("hostelRoom.confirm.saveConfirm")}
        cancelLabel={t("hostelRoom.confirm.cancel")}
      />
    </>
  );
};

export default HostelRoomPage;
