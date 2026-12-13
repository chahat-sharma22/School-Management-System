"use client";

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { MdEvent } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import { fetchEvents, deleteEvent } from "@/shared/services/frontCMS/Event/page";
import { debounce } from "lodash";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import type { EventData } from "@/shared/services/frontCMS/Event/page";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

interface Event {
  id: number;
  title: string;
  date: string;
  venue: string;
}

function formatDateRange(startDate: string, endDate: string): string {
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return `${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getDate().toString().padStart(2, "0")}/${date.getFullYear()}`;
  };
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

export default function EventListPage() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front CMS", "Event")

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    handleSearchChange();
    return () => {
      handleSearchChange.cancel();
    };
  }, [searchTerm, t]);

  const fetchEventsData = useCallback(async () => {
    setLoading(true);
    try {
      const apiEvents: EventData[] = await fetchEvents();
      const processedEvents: Event[] = apiEvents.map((e) => ({
        id: e.id,
        title: e.title,
        date: formatDateRange(e.event_start_date, e.event_end_date),
        venue: e.venue || ""
      }));
      setEvents(processedEvents);
      setTotal(processedEvents.length);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("eventList.actions.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setEvents([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchEventsData();
  }, [fetchEventsData]);

  const sortedFiltered = useMemo(() => {
    let arr = [...events];
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      arr = arr.filter(
        (e) =>
          e.title.toLowerCase().includes(q) || e.date.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q)
      );
    }
    if (sortConfig) {
      arr.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof Event];
        const bVal = b[sortConfig.key as keyof Event];
        if (aVal < bVal) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }
    return arr;
  }, [events, searchTerm, sortConfig]);

  const totalPages = Math.ceil(sortedFiltered.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = sortedFiltered.slice(startIndex, endIndex);

  const handleSort = useCallback((config: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(config);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleDeleteClick = (item: Event) => {
    setEventToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!eventToDelete) return;
    setLoading(true);
    try {
      await deleteEvent(eventToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("eventList.actions.deleted")}
          subText={eventToDelete.title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await fetchEventsData();
      setEventToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("eventList.actions.deleteFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const handleNewEvent = () => {
    router.push("/school-admin/frontCMS/event/addEvent");
  };

  const handleEdit = (eventId: number) => {
    router.push(`/school-admin/frontCMS/event/addEvent?id=${eventId}`);
  };

  const columns = [
    {
      header: t("eventList.columns.title"),
      accessor: "title",
      width: "300px",
      minWidth: "250px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.title}</div>
    },
    {
      header: t("eventList.columns.date"),
      accessor: "date",
      width: "150px",
      minWidth: "120px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.date}</div>
    },
    {
      header: t("eventList.columns.venue"),
      accessor: "venue",
      width: "200px",
      minWidth: "150px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.venue || t("eventList.columns.noVenue")}</div>
    },
    {
      header: t("eventList.columns.action"),
      accessor: "action",
      width: "120px",
      minWidth: "100px",
      align: "center" as const,
      cell: (_: any, row: any) => (
        <div className="flex justify-center items-center gap-4">
          {actions?.includes("EDIT") && (<button title={t("eventList.actions.edit")} onClick={() => handleEdit(row.id)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>)}
          {actions?.includes("DELETE") && (<button
            title={t("eventList.actions.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>)}
        </div>
      )
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-blue rounded-full p-3 mr-4">
              <MdEvent size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("eventList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("eventList.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("eventList.search.placeholder")}
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {actions?.includes("ADD") && (<Button
              text={t("eventList.actions.add")}
              onClick={handleNewEvent}
              className="mb-2 h-10 px-6 !bg-[#003EBF] text-white"
            />)}
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.frontCMS.event"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "title",
                "event_start_date",
                "event_end_date",
                "venue",
              ]}
              options={['csv', 'excel', 'pdf', 'print']}
              tableRef={tableRef}
            />
          </div>
        </Flex>

        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            {actions?.includes("VIEW") && (
              <CustomTable
                columns={columns}
                data={currentRecords}
                loading={loading}
                pagination={pagination}
                totalItems={sortedFiltered.length}
                onPaginationChange={handlePaginationChange}
                onSort={handleSort}
                defaultSort={sortConfig || undefined}
                className="min-w-[800px] w-full"
                maxHeight="600px"
              />
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("eventList.modal.deleteTitle")}
        message={t("eventList.modal.deleteMessage")}
        confirmLabel={t("eventList.modal.confirm")}
        cancelLabel={t("eventList.modal.cancel")}
        type="delete"
      />
    </Stack>
  );
}
