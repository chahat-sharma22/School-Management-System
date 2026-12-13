"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { FiCalendar } from "react-icons/fi";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { Modal } from "@/components/ui/Modal";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import type { Column } from "@/components/ui/CommonTable";
import ExportMenu from "@/components/ui/ExportMenu";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  fetchAnnualCalendarsPaginated,
  createAnnualCalendar,
  updateAnnualCalendar,
  deleteAnnualCalendar,
  type AnnualCalendarEntry,
} from "@/lib/api/annual-calendar/annual-calendar";
import {
  fetchAllHolidayTypes,
  type HolidayType,
} from "@/lib/api/annual-calendar/holiday-type";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import { getCurrentTenantId } from "@/lib/utils";

const buildExportFilters = (
  appliedType: string,
  appliedSearchTerm: string,
  holidayTypes: { id: number; name: string }[]
): any[] => {
  const tenantId = getCurrentTenantId() ?? null;
  const filters: any[] = [];

  // Base conditions
  if (tenantId) {
    filters.push(["tenant", "=", tenantId], ["active", "=", true]);
  }

  // Filter by selected type (dropdown)
  if (appliedType !== "All") {
    filters.push(["type", "=", Number(appliedType)]);
  }

  // Filter by search term (description, date fields, OR matching type name)
  if (appliedSearchTerm) {
    // 🔍 Match the search term with any type name
    const matchedType = holidayTypes.find((t) =>
      t.name.toLowerCase().includes(appliedSearchTerm.toLowerCase())
    );

    filters.push([
      "OR",
      ["description", "ilike", `%${appliedSearchTerm}%`],
      ["from_date", "ilike", `%${appliedSearchTerm}%`],
      ["to_date", "ilike", `%${appliedSearchTerm}%`],
      ["date_range", "ilike", `%${appliedSearchTerm}%`],
      ...(matchedType ? [["type", "=", matchedType.id]] : []), // ✅ match by type id if type name matches
    ]);
  }

  return filters;
};




export default function AnnualCalendarPage() {
  const { t } = useTranslation();
  const [calendarEntries, setCalendarEntries] = useState<AnnualCalendarEntry[]>([]);
  const [holidayTypes, setHolidayTypes] = useState<HolidayType[]>([]);
  const [holidayTypesLoading, setHolidayTypesLoading] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [appliedType, setAppliedType] = useState<string>("All");
  const [appliedSearchTerm, setAppliedSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<AnnualCalendarEntry | null>(null);
  const [formData, setFormData] = useState({
    type: "",
    from_date: "",
    to_date: "",
    description: "",
    front_site: true,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const [deleteModal, setDeleteModal] = useState(false);
  const [saveModal, setSaveModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const actions = getModuleActions("Annual Calendar", "Annual Calendar");
  const router = useRouter();
  const tableRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setHolidayTypesLoading(true);
    fetchAllHolidayTypes()
      .then(setHolidayTypes)
      .catch(() => setHolidayTypes([]))
      .finally(() => setHolidayTypesLoading(false));
  }, []);
  const fetchData = async (
    page = 1,
    size = pageSize,
    type = appliedType,
    search = appliedSearchTerm
  ) => {
    setLoading(true);
    try {
      const response = await fetchAnnualCalendarsPaginated(page, size, type, search);
      setCalendarEntries(response.data);
      setTotalItems(response.total || 0);
    } catch (e) {
      setCalendarEntries([]);
      toast.custom((tItem) => <Toast type="error" message={t("Calendar.annualCalendar.Failed to load calendar entries")} onClose={(() => toast.dismiss(tItem.id))}></Toast>)
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("isAuthenticated") !== "true") {
      router.replace("/login");
    }
    fetchData(1, pageSize);
  }, [router]);
  const handleSearch = () => {
    setAppliedType(selectedType);
    setAppliedSearchTerm(searchTerm);
    setCurrentPage(1);
    fetchData(1, pageSize, selectedType, searchTerm);
  };
  const handleAddEvent = () => {
    setEditingEntry(null);
    setFormData({
      type: "",
      from_date: "",
      to_date: "",
      description: "",
      front_site: true,
    });
    setIsModalOpen(true);
  };
  const handleEditEvent = (entry: AnnualCalendarEntry) => {
    const formatDate = (d: any) => {
      if (!d) return "";
      const parsed = new Date(d?.year, d?.month - 1, d?.day + 1);
      return isNaN(parsed.getTime()) ? "" : parsed.toISOString().split("T")[0];
    };
    setEditingEntry(entry);
    setFormData({
      type: String(entry.type),
      from_date: formatDate(entry.from_date),
      to_date: formatDate(entry.to_date),
      description: entry.description || "",
      front_site: entry.front_site ?? true,
    });
    setIsModalOpen(true);
  };
  const handleSaveEvent = () => {
    if (!formData.type || !formData.from_date || !formData.to_date || !formData.description) {
      toast.custom((tItem) => <Toast type="error" message={t("Calendar.annualCalendar.Please fill in all required fields")} onClose={(() => toast.dismiss(tItem.id))}></Toast>)

      return;
    }
    setIsModalOpen(false);
    setTimeout(() => setSaveModal(true), 200);
  };
  const confirmSave = async () => {
    setLoading(true);
    try {
      if (editingEntry) {
        await updateAnnualCalendar(editingEntry.id, {
          ...formData,
          type: Number(formData.type),
        });
        toast.custom((tItem) => <Toast type="success" message={t("Calendar.annualCalendar.updated successdfully")} onClose={() => toast.dismiss(tItem.id)}></Toast>)
      } else {
        await createAnnualCalendar({
          ...formData,
          type: Number(formData.type),
          active: true,
        });
        toast.custom((tItem) => <Toast type="success" message={t("Calendar.annualCalendar.Created successfully")} onClose={() => toast.dismiss(tItem.id)}></Toast>)

      }
      fetchData();
    } catch {
      toast.custom((tItem) => <Toast type="error" message={t("Calendar.annualCalendar.Failed to save")} onClose={() => toast.dismiss(tItem.id)}></Toast>)

    } finally {
      setLoading(false);
      setSaveModal(false);
    }
  };
  const handleDeleteEvent = (id: number) => {
    setDeleteTargetId(id);
    setDeleteModal(true);
  };
  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setLoading(true);
    try {
      await deleteAnnualCalendar(deleteTargetId);
      toast.custom((tItem) => <Toast type="success" message={t("Calendar.annualCalendar.Deleted successfully")} onClose={() => toast.dismiss(tItem.id)}></Toast>)

      fetchData();
    } catch {
      toast.custom((tItem) => <Toast type="success" message={t("Calendar.annualCalendar.Failed to delete")} onClose={() => toast.dismiss(tItem.id)}></Toast>)

    } finally {
      setDeleteModal(false);
      setDeleteTargetId(null);
      setLoading(false);
    }
  };

  const tableColumns: Column<AnnualCalendarEntry>[] = [
    {
      header: t("Calendar.annualCalendar.Date"),
      accessor: "date_range",
      cell: (_, row) => (
        <span className="font-medium text-gray-900">
          {row.date_range || `${row.from_date} To ${row.to_date}`}
        </span>
      ),
    },
    { header: t("Calendar.annualCalendar.Type"), accessor: "type_name" },
    { header: t("Calendar.annualCalendar.Description"), accessor: "description" },
    {
      header: t("Calendar.annualCalendar.Front Site"),
      accessor: "front_site",
      cell: (_, row) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium ${row.front_site ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
            }`}
        >
          {row.front_site ? "Yes" : "No"}
        </span>
      ),
    },
    {
      header: t("Calendar.annualCalendar.Action"),
      accessor: "action",
      cell: (_, row) => (
        <Flex gap={2}>
          {actions?.includes("EDIT") && <Button onClick={() => handleEditEvent(row)} variant="text" className="!px-1">
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-green-600" />
          </Button>}
          {actions?.includes("DELETE") && <Button onClick={() => handleDeleteEvent(row.id)} variant="text" className="!px-1">
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-600" />
          </Button>}
        </Flex>
      ),
    },
  ];

  return (
    <Stack direction="col" gap={6} className="w-full">
      {/* Header */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <Flex justify="between" align="center">
          <Flex align="center" gap={3}>
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3">
              <FiCalendar size={28} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-800">{t("Calendar.annualCalendar.Annual Calendar")}</h1>
              <p className="text-sm text-gray-400">
                {t("Calendar.annualCalendar.Manage holidays and annual events easily.")}
              </p>
            </div>
          </Flex>
          {actions?.includes("ADD") && <Button
            onClick={handleAddEvent}
            className="bg-[#4E99AD] text-white px-4 py-1.5 rounded-md flex items-center gap-2"
          >
            {t("Calendar.annualCalendar.Add")}
          </Button>}
        </Flex>
      </div>

      {/* Filter & Search Section */}
      <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
        <Flex gap={4} align="end" wrap="wrap" className="items-end">
          {/* Type Field */}
          <FormField label={t("Calendar.annualCalendar.Type")} className="min-w-[200px]">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm"
            >
              <option value="All">{t("Calendar.annualCalendar.All")}</option>
              {holidayTypes.map((type) => (
                <option key={type.id} value={String(type.id)}>
                  {type.name}
                </option>
              ))}
            </select>
          </FormField>

          {/* Search Field */}
          <FormField label={t("Calendar.annualCalendar.Search")} className="flex-1 min-w-[250px]">
            <Input
              placeholder={t("Calendar.annualCalendar.Search by description")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-9"
            />
          </FormField>


          <FormField className="flex justify-end min-w-[250px]">
            <Button
              onClick={handleSearch}
              className="bg-[#4E99AD] text-white h-9 rounded-md"
            >
              {t("Calendar.annualCalendar.Search")}
            </Button>
          </FormField>
          <FormField>
            <ExportMenu
              model="school.annual.calendar"
              userId={Number(localStorage.getItem("userId")) || 1}
              fields={[
                "type_name",
                "from_date",
                "to_date",
                "description",
                "date_range",
                "duration_days",
                "front_site",
              ]}
              options={["csv", "excel", "pdf", "print"]}
              tableRef={tableRef}
              filters={buildExportFilters(selectedType, searchTerm, holidayTypes)}

              disabled={loading || totalItems === 0}
            />
          </FormField>

        </Flex>




        {/* </div> */}

        {/* Table Section */}
        {/* <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200"> */}
        <Flex justify="between" align="center" className="mb-4 mt-4">
          <h2 className="text-lg font-semibold text-gray-800">{t("Calendar.annualCalendar.Calendar List")}</h2>
        </Flex>

        <div ref={tableRef}>
          <CommonTable<AnnualCalendarEntry>
            columns={tableColumns}
            data={calendarEntries}
            loading={loading}
            totalItems={totalItems}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={(p) => setCurrentPage(p)}
            onPageSizeChange={(s) => setPageSize(s)}
          />
        </div>
      </div>
      {/* </div> */}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEntry ? t("Calendar.annualCalendar.Edit Calendar Event") : t("Calendar.annualCalendar.Add Calendar Event")}
      >
        <Stack direction="col" gap={4}>
          <FormField label={t("Calendar.annualCalendar.Type")} required>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm"
              disabled={holidayTypesLoading}
            >
              <option value="">
                {holidayTypesLoading ? t("Calendar.annualCalendar.Loading...") : t("Calendar.annualCalendar.Select Type")}
              </option>
              {holidayTypes.map((type) => (
                <option key={type.id} value={String(type.id)}>
                  {type.name}
                </option>
              ))}
            </select>
          </FormField>

          <Flex gap={4}>
            <FormField label={t("Calendar.annualCalendar.From Date")} required className="flex-1">
              <Input
                type="date"
                value={formData.from_date}
                onChange={(e) => setFormData({ ...formData, from_date: e.target.value })}
              />
            </FormField>
            <FormField label={t("Calendar.annualCalendar.To Date")} required className="flex-1">
              <Input
                type="date"
                value={formData.to_date}
                onChange={(e) => setFormData({ ...formData, to_date: e.target.value })}
              />
            </FormField>
          </Flex>

          <FormField label={t("Calendar.annualCalendar.Description")} required>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={t("Calendar.annualCalendar.Enter description...")}
              className="w-full border rounded-md px-3 py-2 text-sm"
            />
          </FormField>

          <FormField label={t("Calendar.annualCalendar.Show on Front Site")}>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.front_site}
                onChange={(e) => setFormData({ ...formData, front_site: e.target.checked })}
              />
              <span>{t("Calendar.annualCalendar.Display on front site")}</span>
            </label>
          </FormField>

          <Flex justify="end">
            <Button
              onClick={handleSaveEvent}
              className="bg-[#4E99AD] text-white px-4 py-1.5 rounded-md"
            >
              {t("Calendar.annualCalendar.Save")}
            </Button>
          </Flex>
        </Stack>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("Calendar.annualCalendar.Are you sure?")}
        message={t("Calendar.annualCalendar.This action will delete your calendar event.")}
        confirmLabel={t("Calendar.annualCalendar.Yes, delete it")}
        cancelLabel={t("Calendar.annualCalendar.Cancel")}
        type="delete"
      />

      {/* Confirm Save/Edit */}
      <ConfirmModal
        isOpen={saveModal}
        onClose={() => setSaveModal(false)}
        onConfirm={confirmSave}
        title={t("Calendar.annualCalendar.Are you sure?")}
        message={editingEntry ? t("Calendar.annualCalendar.This action will edit your item.") : t("Calendar.annualCalendar.This will create a new event.")}
        confirmLabel={editingEntry ? t("Calendar.annualCalendar.Yes, edit it") : t("Calendar.annualCalendar.Yes, save it")}
        cancelLabel={t("Calendar.annualCalendar.Cancel")}
        type="save"
      />
    </Stack>
  );
}
