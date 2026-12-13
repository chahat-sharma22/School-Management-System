"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CustomTable from "@/shared/core/CustomTable";
import type { Column, SortConfig } from "@/shared/core/CustomTable";
import { Input } from "@/components/ui/Input";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { Typography } from "@mui/material";
import Button from "@/components/ui/Button";
import { getCalendarEvents, deleteEvent } from "@/shared/services/alumni";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import { RiEdit2Fill, RiDeleteBin5Fill, RiAddLine } from "react-icons/ri";
import { MdMenu } from "react-icons/md";
import EventsForm from "./EventsForm";
import DisplayEvent from "./DisplayEvent";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { useTranslation } from "react-i18next"; // ✅ Added i18n import
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

type EventRow = {
  id: number;
  event_title: string;
  class_section: string;
  pass_out_session: string;
  from_date: string;
  to_date: string;
  event_for?: string;
  note?: string;
  photo_url?: string;
  sections?: string[];
  classId?: string;
  passOutSessionId?: string;
  event_notification_message?: string;
  email_notification?: boolean;
};

function formatDate(date: string | null | undefined | any): string {
  if (!date) return "";

  if (typeof date === "object" && date.year && date.month && date.day) {
    const year = date.year;
    const month = String(date.month).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  if (typeof date === "string") {
    return date;
  }

  return "";
}

function formatClassSection(classSection: any): string {
  if (!classSection) return "All Alumni";

  if (typeof classSection === "object") {
    const className = classSection["class_"]?.name || "Unknown Class";
    const sections = classSection["section."];
    if (Array.isArray(sections) && sections.length > 0) {
      const sectionNames = sections.map((s: any) => s.name).join(", ");
      return `${className} - ${sectionNames}`;
    }
    return className;
  }

  return String(classSection);
}

function formatPassOutSession(passOutSession: any): string {
  if (!passOutSession) return "";
  if (typeof passOutSession === "object") {
    return passOutSession.name || String(passOutSession.id) || "";
  }
  return String(passOutSession);
}

interface EventsListProps {
  onEventChange?: () => void;
}

export default function EventsList({ onEventChange }: EventsListProps) {
  const { t } = useTranslation(); // ✅ Initialize translation hook

  const [data, setData] = useState<EventRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [search, setSearch] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);
  const [isDisplayModalOpen, setIsDisplayModalOpen] = useState(false);
  const [viewingEvent, setViewingEvent] = useState<EventRow | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<EventRow | null>(null);
  const searchRef = useRef("");
  const actions = getModuleActions("Alumni", "Events")
  const tableRef = useRef<HTMLDivElement>(null);
  searchRef.current = search;

  const columns: Column<EventRow>[] = useMemo(
    () => [
      {
        header: t("eventsList.table.eventTitle"),
        accessor: "event_title",
        width: "200px",
        minWidth: "200px",
        sortable: true,
        cell: (_v, row) => <div className="text-sm font-medium">{row.event_title}</div>
      },
      {
        header: t("eventsList.table.classSection"),
        accessor: "class_section",
        width: "150px",
        minWidth: "150px",
        sortable: true,
        cell: (_v, row) => <div className="text-sm">{row.class_section}</div>
      },
      {
        header: t("eventsList.table.passOutSession"),
        accessor: "pass_out_session",
        width: "150px",
        minWidth: "150px",
        sortable: true,
        cell: (_v, row) => <div className="text-sm">{row.pass_out_session}</div>
      },
      {
        header: t("eventsList.table.fromDate"),
        accessor: "from_date",
        width: "120px",
        minWidth: "120px",
        sortable: true,
        align: "center",
        cell: (v) => <div className="text-sm">{formatDate(v as string)}</div>
      },
      {
        header: t("eventsList.table.toDate"),
        accessor: "to_date",
        width: "120px",
        minWidth: "120px",
        sortable: true,
        align: "center",
        cell: (v) => <div className="text-sm">{formatDate(v as string)}</div>
      },
      {
        header: t("eventsList.table.actions"),
        accessor: "action",
        width: "120px",
        minWidth: "120px",
        align: "center",
        cell: (_v, row) => (
          <div className="flex items-center justify-center gap-2">
            {actions?.includes("VIEW") && (
              <button
                onClick={() => handleViewClick(row)}
                className="p-1 text-gray-400 hover:text-[#4E99AD] transition-colors"
                title={t("eventsList.actions.view")}
              >
                <MdMenu size={22} className="bg-blue-light text-[#4E99AD]"/>
              </button>
            )}
            {actions?.includes("EDIT") && (
              <button
                onClick={() => handleEditEvent(row)}
                className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                title={t("eventsList.actions.edit")}
              >
                <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
              </button>
            )}
            {actions?.includes("DELETE") && (
              <button
                onClick={() => handleDeleteClick(row)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                title={t("eventsList.actions.delete")}
              >
                <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-600" />
              </button>
            )}
          </div>
        )
      }
    ],
    [t]
  );

  const fetchData = useCallback(
    (q: string, page: number, limit: number, sort: SortConfig | null) => {
      setLoading(true);
      const offset = (page - 1) * limit;

      getCalendarEvents()
        .then((response) => {
          let transformedData: EventRow[] = [];

          if (Array.isArray(response)) {
            transformedData = response.map((item: any) => ({
              id: item.id || Math.random(),
              event_title: item.event_title || item.title || t("eventsList.defaults.untitled"),
              class_section: formatClassSection(item.class_section),
              pass_out_session: formatPassOutSession(item.pass_out_session),
              from_date: formatDate(item.from_date || item.start_date),
              to_date: formatDate(item.to_date || item.end_date),
              event_for: item.event_for,
              note: item.note,
              photo_url: item.photo_url,
              sections: item.class_section?.["section."]?.map((s: any) => s.id.toString()) || [],
              classId: item.class_section?.["class_"]?.id?.toString() || "",
              passOutSessionId: item.pass_out_session?.id?.toString() || "",
              event_notification_message: item.event_notification_message,
              email_notification: item.email_notification
            }));
          }

          if (q) {
            transformedData = transformedData.filter(
              (item) =>
                item.event_title.toLowerCase().includes(q.toLowerCase()) ||
                item.class_section.toLowerCase().includes(q.toLowerCase()) ||
                item.pass_out_session.toLowerCase().includes(q.toLowerCase())
            );
          }

          // Apply sorting
          if (sort) {
            transformedData.sort((a, b) => {
              const aVal = a[sort.key as keyof EventRow];
              const bVal = b[sort.key as keyof EventRow];

              // Handle undefined values
              if (aVal === undefined && bVal === undefined) return 0;
              if (aVal === undefined) return sort.direction === 'asc' ? 1 : -1;
              if (bVal === undefined) return sort.direction === 'asc' ? -1 : 1;

              if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
              if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
              return 0;
            });
          }

          // Apply pagination
          const total = transformedData.length;
          const paginatedData = transformedData.slice(offset, offset + limit);

          setData(paginatedData);
          setTotal(total);
        })
        .catch((err: any) => {
          console.error("Failed to fetch events:", err);
          toast.custom((tId) => (
            <Toast
              type="error"
              message={t("eventsList.toast.fetchError")}
              subText={err?.message || ""}
              onClose={() => toast.dismiss(tId.id)}
            />
          ));
          setData([]);
          setTotal(0);
        })
        .finally(() => setLoading(false));
    },
    [t]
  );

  useEffect(() => {
    fetchData(searchRef.current, pagination.page, pagination.limit, sortConfig);
  }, [fetchData, pagination, sortConfig]);

  function handleViewClick(row: EventRow): void {
    setViewingEvent(row);
    setIsDisplayModalOpen(true);
  }

  function handleDeleteClick(row: EventRow): void {
    setEventToDelete(row);
    setIsDeleteModalOpen(true);
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!eventToDelete) return;

    setLoading(true);
    try {
      await deleteEvent(eventToDelete.id);
      toast.custom((tId) => (
        <Toast
          type="success"
          message={t("eventsList.toast.deleteSuccess")}
          subText={t("eventsList.toast.deleteSub")}
          onClose={() => toast.dismiss(tId.id)}
        />
      ));
      fetchData(searchRef.current, pagination.page, pagination.limit, sortConfig);
      if (onEventChange) onEventChange();
    } catch (error: any) {
      toast.custom((tId) => (
        <Toast
          type="error"
          message={t("eventsList.toast.deleteError")}
          subText={error?.message || t("eventsList.toast.tryAgain")}
          onClose={() => toast.dismiss(tId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setIsDeleteModalOpen(false);
      setEventToDelete(null);
    }
  }

  function handleAddEvent(): void {
    setEditingEvent(null);
    setIsFormOpen(true);
  }

  function handleEditEvent(event: EventRow): void {
    // Transform the event data to match the form's expected structure
    const editData = {
      id: event.id,
      eventFor: event.event_for === "all_alumni" ? "all" : "class",
      passOutSession: event.passOutSessionId || "",
      classId: event.classId || "",
      sections: event.sections || [],
      eventTitle: event.event_title,
      fromDate: event.from_date,
      toDate: event.to_date,
      photo: null, // We'll handle photo separately if needed
      note: event.note || "",
      notificationMessage: event.event_notification_message || "", // This might need to be added to the API response
      email_notification: event.email_notification || false
    };
    setEditingEvent(editData as any);
    setIsFormOpen(true);
  }

  function handleFormSave(formData: any): void {
    console.log("Event saved:", formData);
    // Refresh the data
    fetchData(searchRef.current, pagination.page, pagination.limit, sortConfig);

    // Trigger calendar refresh
    if (onEventChange) {
      onEventChange();
    }
  }

  function handleFormClose(): void {
    setIsFormOpen(false);
    setEditingEvent(null);
  }

  function handleDisplayModalClose(): void {
    setIsDisplayModalOpen(false);
    setViewingEvent(null);
  }

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div>
              <Typography variant="h5" style={{ fontWeight: 400 }}>
                {t("eventsList.title")}
              </Typography>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("eventsList.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <Input
                placeholder={t("eventsList.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10"
              />
            </div>
            {actions?.includes("ADD") && (
              <Button
                text={t("eventsList.addButton")}
                onClick={handleAddEvent}
                className="h-10 px-4 flex items-center gap-2"
                icon={<RiAddLine size={16} />}
              />
            )}
            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.event"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={[
                  "id",
                  "event_title",
                  // "class_section",
                  "select_class",
                  "sections",
                  "pass_out_session",
                  "from_date",
                  "to_date"
                ]}
                options={['csv', 'excel', 'pdf', 'print']}
                tableRef={tableRef}
              />
            </div>
          </div>
        </Flex>

        <div className="pl-2 pr-2 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={columns}
              data={data}
              loading={loading}
              pagination={pagination}
              totalItems={total}
              onPaginationChange={setPagination}
              onSort={(next) => setSortConfig(next)}
              defaultSort={sortConfig || undefined}
              className="min-w-[900px] w-full"
              maxHeight="600px"
            />
          </div>
        </div>
      </section>

      <EventsForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={() => fetchData(search, pagination.page, pagination.limit, sortConfig)}
        editData={editingEvent}
        isEdit={!!editingEvent}
      />

      <DisplayEvent isOpen={isDisplayModalOpen} onClose={() => setIsDisplayModalOpen(false)} eventData={viewingEvent} />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t("eventsList.confirm.title")}
        message={t("eventsList.confirm.message", { title: eventToDelete?.event_title })}
        confirmLabel={t("eventsList.confirm.confirm")}
        cancelLabel={t("eventsList.confirm.cancel")}
        type="delete"
      />
    </Stack>
  );
}
