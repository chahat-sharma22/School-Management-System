"use client";
import React, { useEffect, useState, useRef, ChangeEvent } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import CommonTable, { Column } from "@/components/ui/CommonTable";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { FaCalendarAlt } from "react-icons/fa";
import { useForm, SubmitHandler } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { fetchSessions, fetchSessionCount, createSession } from "@/lib/api/system-settings/session-settings";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

type TrytonDate = {
  __class__?: string;
  year?: number;
  month?: number;
  day?: number;
};

type Session = {
  id: number;
  name: string;
  start_date?: TrytonDate;
  end_date?: TrytonDate;
  is_current?: boolean;
};

export default function SessionManagement() {
  const { t } = useTranslation();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [pendingSession, setPendingSession] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const tableRef = useRef<HTMLDivElement>(null);

  const schema = yup.object().shape({
    name: yup.string().required(t("sessionManagement.errors.nameRequired")),
    start_date: yup.string().required(t("sessionManagement.errors.startDateRequired")),
    end_date: yup.string().required(t("sessionManagement.errors.endDateRequired"))
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ resolver: yupResolver(schema) });

  const formatTrytonDate = (d?: TrytonDate): string => {
    if (!d?.year || !d?.month || !d?.day) return "";
    return `${String(d.day).padStart(2, "0")}-${String(d.month).padStart(2, "0")}-${d.year}`;
  };

  const toTrytonDate = (dateStr: string): TrytonDate => {
    if (!dateStr) return {};
    const [year, month, day] = dateStr.split("-").map(Number);
    return { __class__: "date", year, month, day };
  };

  const fetchData = async (page = 1, size = 10, searchQuery = "") => {
    setLoading(true);
    const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
    try {
      const offset = (page - 1) * size;
      const filters: any[] = [];
      if (searchQuery) {
        filters.push(["name", "ilike", `%${searchQuery}%`], ["tenant", "=", tenantId]);
      } else {
        filters.push(["tenant", "=", tenantId]);
      }

      const [countRes, dataRes] = await Promise.all([fetchSessionCount(filters), fetchSessions(offset, size, filters)]);

      const total = typeof countRes === "number" ? countRes : 0;
      const records = Array.isArray(dataRes) ? dataRes : [];
      setSessions(records);
      setTotalItems(total);
      setCurrentPage(page);
      setPageSize(size);
    } catch (err) {
      console.error("Failed to fetch sessions", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [t]);

  const buildExportFilters = (searchQuery = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    if (searchQuery) {
      filters.push(["AND", ["active", "=", true], ["OR", ["name", "ilike", `%${searchQuery}%`]]]);
    }

    return filters;
  };

  const onSubmit: SubmitHandler<any> = async (data) => {
    setPendingSession(data);
    setSaveModalOpen(true);
  };

  const confirmSave = async () => {
    if (!pendingSession) return;
    setLoading(true);
    try {
      await createSession({
        name: pendingSession.name,
        start_date: toTrytonDate(pendingSession.start_date),
        end_date: toTrytonDate(pendingSession.end_date)
      });

      toast.custom((tItem) => (
        <Toast type="success" message={t("sessionManagement.toast.success")} onClose={() => toast.dismiss(tItem.id)} />
      ));

      // Dispatch custom event to notify other components (like Sidebar) that a new session was created
      window.dispatchEvent(new CustomEvent("sessionCreated", { detail: { sessionId: null } }));

      reset();
      fetchData(currentPage, pageSize);
    } catch (err) {
      console.error("Failed to create session:", err);
    } finally {
      setLoading(false);
      setSaveModalOpen(false);
      setPendingSession(null);
    }
  };

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchData(1, pageSize, val);
  };

  const columns: Column<Session>[] = [
    { header: t("sessionManagement.columns.sessionName"), accessor: "name", cell: (v) => String(v ?? "") },
    {
      header: t("sessionManagement.columns.startDate"),
      accessor: "start_date",
      cell: (v) => formatTrytonDate(v as TrytonDate)
    },
    {
      header: t("sessionManagement.columns.endDate"),
      accessor: "end_date",
      cell: (v) => formatTrytonDate(v as TrytonDate)
    },
    {
      header: t("sessionManagement.columns.active"),
      accessor: "is_current",
      cell: (v) =>
        v ? (
          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">
            {t("sessionManagement.activeBadge")}
          </span>
        ) : (
          ""
        )
    }
  ];

  return (
    <>
      <section className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center">
          <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
            <FaCalendarAlt size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-medium leading-none tracking-wide text-gray-800">
              {t("sessionManagement.title")}
            </h2>
            <div className="text-[12.5px] text-gray-400 mt-1.5">{t("sessionManagement.subtitle")}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <FormField label={t("sessionManagement.form.sessionName")} required>
            <Input type="text" placeholder={t("sessionManagement.form.placeholderSessionName")} {...register("name")} />
            {errors.name && <p className="text-red-500 text-xs">{errors.name.message}</p>}
          </FormField>

          <FormField label={t("sessionManagement.form.startDate")} required>
            <Input type="date" {...register("start_date")} className="cursor-pointer" />
            {errors.start_date && <p className="text-red-500 text-xs">{errors.start_date.message}</p>}
          </FormField>

          <FormField label={t("sessionManagement.form.endDate")} required>
            <Input type="date" {...register("end_date")} className="cursor-pointer" />
            {errors.end_date && <p className="text-red-500 text-xs">{errors.end_date.message}</p>}
          </FormField>
        </div>

        <div className="flex items-center justify-end mt-6">
          <button
            onClick={handleSubmit(onSubmit)}
            className="bg-[#4E99AD] hover:bg-[#4E99AD] text-white text-sm font-medium px-6 py-2 rounded-lg h-10"
            disabled={loading}
          >
            {loading ? t("sessionManagement.button.saving") : t("sessionManagement.button.create")}
          </button>
        </div>
      </section>
      <div className="flex justify-between items-center mt-6 mb-1"></div>

      <div ref={tableRef}>
        <CommonTable
          title={t("sessionManagement.table.title")}
          icon={<FaCalendarAlt size={28} />}
          titleRight={
            <FormField>
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="search through sessions ..."
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full h-10 placeholder:italic placeholder:text-gray-400/60 placeholder:font-normal"
                />
                <span>
                  <ExportMenu
                    model="school.academic.year"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={["name", "start_date", "end_date", "is_current"]}
                    fileName="hostels"
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    filters={buildExportFilters(search)}
                    disabled={loading || totalItems === 0}
                  />
                </span>
              </div>
            </FormField>
          }
          subTitle={t("sessionManagement.table.subtitle")}
          columns={columns}
          data={sessions}
          pageSize={pageSize}
          totalItems={totalItems}
          currentPage={currentPage}
          onPageChange={(page: number) => fetchData(page, pageSize, search)}
          loading={loading}
          loadingText="Loading sessions..."
        />
      </div>

      <ConfirmModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onConfirm={() => void confirmSave()}
        title={t("sessionManagement.modal.title")}
        type="save"
        message={t("sessionManagement.modal.message")}
        confirmLabel={t("sessionManagement.modal.confirm")}
        cancelLabel={t("sessionManagement.modal.cancel")}
      />
    </>
  );
}
