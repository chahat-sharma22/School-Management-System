"use client";
import React, { useEffect, useState } from "react";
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
import { FaBed } from "react-icons/fa";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useForm, SubmitHandler } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useCurrencyStore } from "@/lib/store/currencyStore";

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

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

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
    hostel: yup.number().required("Hostel is required").min(1, "Hostel is required"),
    room_no: yup.string().required("Room number is required"),
    room_type: yup.number().required("Room Type is required").min(1, "Room Type is required"),
    no_of_bed: yup.number().required("Number Of Bed is required").min(1, "No. of Beds must be greater than or equal to 1"),
    cost_per_bed: yup.number().required("Cost per bed is required").min(1, "Cost per Bed must be greater than or equal to 1"),
    description: yup.string(),
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm({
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
              // ["cost_per_bed", "ilike", `%${searchQuery}%`]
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
        cost_bed:  room.cost_per_bed.decimal,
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
        console.log("data", data)
        await createHostelRoom(data);
        toast.custom((t) => <Toast type="info" message="Hostel Room created successfully" onClose={() => toast.dismiss(t.id)} />);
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
      toast.custom((t) => <Toast type="success" message="Hostel Room updated successfully" onClose={() => toast.dismiss(t.id)} />);
      reset();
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
      toast.custom((t) => <Toast type="error" message="Room deleted successfully" onClose={() => toast.dismiss(t.id)} />);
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
    { header: "Hostel", accessor: "hostel_name", cell: (v) => String(v ?? "") },
    { header: "Room No./Name", accessor: "room_no", cell: (v) => String(v ?? "") },
    { header: "Room Type", accessor: "room_type_name", cell: (v) => String(v ?? "") },
    { header: "Number Of Bed", accessor: "no_of_bed", cell: (v) => String(v ?? "") },
    { header: "Status", accessor: "status", cell: (v) => String(v ?? "") },
    { header: `Cost Per Bed (${currencySymbol})`, accessor: "cost_bed", cell: (v) => String(v ?? "") }
  ];

  return (
    <>
      <section className="mt-4 max-w-screen-2xl w-full">
        <CommonTable
          title="Hostel Rooms"
          icon={<FaBed size={28}className="bg-blue-100 text-[#4E99AD] "/>}
          titleRight={
            <FormField className="w-64">
              <Input placeholder="Search through Room Name" value={search} onChange={handleSearchChange} className="w-full h-10   placeholder:text-gray-400/60 placeholder:font-normal" />
            </FormField>
          }
          subTitle="View Hostel Rooms"
          columns={columns}
          data={rooms}
          pageSize={pageSize}
          totalItems={totalItems}
          currentPage={currentPage}
          onPageChange={(page) => fetchRoomsData(page, pageSize, search)}
          onPageSizeChange={(size) => fetchRoomsData(1, size, search)}
          loading={loading}
          loadingText="Loading Hostel Rooms..."
        />
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Are you sure?"
        message="This action will delete the hostel room."
        confirmLabel="Yes, delete it"
        cancelLabel="Cancel"
        type="delete"
      />

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={confirmSave}
        type="save"
        title="Save Changes?"
        message={`Are you sure you want to save changes to "${pendingEditData?.room_no || editingRoom?.room_no}"?`}
        confirmLabel="Yes, save it"
        cancelLabel="Cancel"
      />
    </>
  );
};

export default HostelRoomPage;
