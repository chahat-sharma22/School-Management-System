"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import ExportMenu from "@/components/ui/ExportMenu";
import { debounce } from "lodash";
import { trytonApiCall, showSuccessToast } from "@/lib/utils";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { MdBusiness } from "react-icons/md";
import { useRouter } from "next/navigation";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Tooltip from "@mui/material/Tooltip";
import Switch from "@mui/material/Switch";
import { deleteTenant, updateTenant } from "@/shared/services/super-admin/business";
import { useTranslation } from "react-i18next";
import { getModuleActionsByModule } from "@/components/layout/sidebar/sidebarUtils";

type BusinessRow = {
  id: number;
  name: string;
  institution_type?: string;
  institution_code?: string;
  registration_number?: string;
  email?: string;
  phone?: string;
  alternate_phone?: string;
  website?: string;
  address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  municipality?: string;
  is_active?: boolean;
  timezone : string;
  currency : string;
  currency_symbol : string;
};

const FIELDS: (keyof BusinessRow | string)[] = [
  "id",
  "name",
  "institution_type",
  "institution_code",
  "registration_number",
  "email",
  "phone",
  "alternate_phone",
  "website",
  "address",
  "city",
  "province",
  "postal_code",
  "municipality",
  "is_active",
  "timezone",
  "currency",
  "currency_symbol"
];

export default function BusinessPage(): React.JSX.Element {
  const { t: t$ } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const searchQueryRef = useRef("");
  const tableRef = useRef<HTMLDivElement>(null);
  searchQueryRef.current = searchQuery;
  const router = useRouter();
  const [confirmState, setConfirmState] = useState<{ open: boolean; type: "delete" | "toggle"; row?: BusinessRow; nextActive?: boolean }>(
    { open: false, type: "delete" }
  );
  const moduleActions = useMemo(() => getModuleActionsByModule("Business"), []);
  const canAdd = moduleActions.includes("ADD");
  const canEdit = moduleActions.includes("EDIT");
  const canExport = moduleActions.includes("EXPORT");
  const canChangeStatus = moduleActions.includes("CHANGE_STATUS");

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleSearchChange();
    return () => handleSearchChange.cancel();
  }, [searchQuery]);

  const buildDomain = useCallback((): any[] => {
    if (!searchQueryRef.current) return [];
    const q = searchQueryRef.current;
    return [
      "OR",
      ["name", "ilike", `%${q}%`],
      ["institution_type", "ilike", `%${q}%`],
      ["institution_code", "ilike", `%${q}%`],
      ["registration_number", "ilike", `%${q}%`],
      ["email", "ilike", `%${q}%`],
      ["phone", "ilike", `%${q}%`],
      ["alternate_phone", "ilike", `%${q}%`],
    //   ["website", "ilike", `%${q}%`],
      ["address", "ilike", `%${q}%`],
      ["city", "ilike", `%${q}%`],
      ["province", "ilike", `%${q}%`],
      ["postal_code", "ilike", `%${q}%`],
      ["municipality", "ilike", `%${q}%`],
    ];
  }, []);

  const fetchList = useCallback(
    async (offset: number, limit: number) => {
      setLoading(true);
      try {
        const domain = buildDomain();
        const listBody = {
          jsonrpc: "2.0",
          method: "model.school.tenant.search_read",
          id: 2,
          params: [domain, offset, limit, [["id", "DESC"]], FIELDS, {}],
        };
        const countBody = {
          jsonrpc: "2.0",
          method: "model.school.tenant.search_count",
          id: 3,
          params: [domain, {}],
        };

        const [listRes, countRes] = await Promise.all([
          trytonApiCall(listBody),
          trytonApiCall(countBody),
        ]);

        const list: BusinessRow[] = Array.isArray(listRes)
          ? (listRes as BusinessRow[])
          : Array.isArray((listRes as any)?.result)
          ? ((listRes as any).result as BusinessRow[])
          : [];

        const count: number = typeof countRes === "number" ? countRes : (countRes as any)?.result || 0;

        setData(list);
        setTotal(count);
      } finally {
        setLoading(false);
      }
    },
    [buildDomain]
  );

  useEffect(() => {
    fetchList((pagination.page - 1) * pagination.limit, pagination.limit);
  }, [fetchList, pagination]);

  const columns = useMemo(
    () => [
      {
        header: t$("SuperAdmin.Business.columns.name"),
        accessor: "name",
        width: "220px",
        minWidth: "180px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.name}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.institutionType"),
        accessor: "institution_type",
        width: "160px",
        minWidth: "140px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.institution_type || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.institutionCode"),
        accessor: "institution_code",
        width: "160px",
        minWidth: "140px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.institution_code || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.registrationNumber"),
        accessor: "registration_number",
        width: "140px",
        minWidth: "120px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.registration_number || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.email"),
        accessor: "email",
        width: "200px",
        minWidth: "180px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.email || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.phone"),
        accessor: "phone",
        width: "140px",
        minWidth: "120px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.phone || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.city"),
        accessor: "city",
        width: "140px",
        minWidth: "120px",
        // sortable: true,
        cell: (_: any, row: BusinessRow) => <div className="text-sm">{row.city || ""}</div>,
      },
      {
        header: t$("SuperAdmin.Business.columns.active"),
        accessor: "is_active",
        width: "100px",
        minWidth: "80px",
        // sortable: true,
        align: "center" as const,
        cell: (_: any, row: BusinessRow) => (
          <div className="text-sm">
            {row.is_active
              ? t$("SuperAdmin.Business.activeStatus.yes")
              : t$("SuperAdmin.Business.activeStatus.no")}
          </div>
        ),
      },
      {
        header: t$("SuperAdmin.Business.columns.action"),
        accessor: "action",
        width: "180px",
        minWidth: "160px",
        align: "left" as const,
        cell: (_: any, row: BusinessRow) => (
          <div className="flex items-center gap-4">
            {canEdit && (
              <button
                title={t$("SuperAdmin.Business.actions.edit")}
                onClick={() => {
                  router.push(`/super-admin/business/manage?id=${row.id}`);
                }}
                className="cursor-pointer"
                disabled={loading}
              >
                <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
              </button>
            )}
            {/* <button
              title="Delete"
              onClick={() => setConfirmState({ open: true, type: "delete", row })}
              className="cursor-pointer"
              disabled={loading}
            >
              <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
            </button> */}
            {canChangeStatus && (
              <Tooltip
                title={
                  row.is_active
                    ? t$("SuperAdmin.Business.activeStatus.deactivateTooltip")
                    : t$("SuperAdmin.Business.activeStatus.activateTooltip")
                }
              >
                <Switch
                  checked={!!row.is_active}
                  onChange={() => setConfirmState({ open: true, type: "toggle", row, nextActive: !row.is_active })}

                  disabled={loading}
                />
              </Tooltip>
            )}
          </div>
        ),
      },
    ],
    [canChangeStatus, canEdit, loading, router, t$]
  );

  const handleSort = (cfg: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(cfg);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const onAdd = () => {
    router.push("/super-admin/business/manage");
  };

  const handleConfirm = async () => {
    const { type, row, nextActive } = confirmState;
    if (!row) return setConfirmState({ open: false, type: "delete" });
    setLoading(true);
    try {
      if (type === "delete") {
        await deleteTenant(row.id);
      } else if (type === "toggle") {
        await updateTenant(row.id, { is_active: nextActive });
        showSuccessToast(
          nextActive
            ? t$("SuperAdmin.Business.toast.activateSuccess")
            : t$("SuperAdmin.Business.toast.deactivateSuccess")
        );
      }
      // refresh list on success
      await fetchList((pagination.page - 1) * pagination.limit, pagination.limit);
    } catch (_) {

    } finally {
      // always close confirmation once API responds
      setConfirmState({ open: false, type: "delete" });
      setLoading(false);
    }
  };

  const confirmTitle =
    confirmState.type === "delete"
      ? t$("SuperAdmin.Business.confirm.deleteTitle")
      : confirmState.nextActive
      ? t$("SuperAdmin.Business.confirm.activateTitle")
      : t$("SuperAdmin.Business.confirm.deactivateTitle");

  const confirmMessage =
    confirmState.type === "delete"
      ? t$("SuperAdmin.Business.confirm.deleteMessage")
      : confirmState.nextActive
      ? t$("SuperAdmin.Business.confirm.activateMessage")
      : t$("SuperAdmin.Business.confirm.deactivateMessage");

  const confirmLabel =
    confirmState.type === "delete"
      ? t$("SuperAdmin.Business.confirm.deleteLabel")
      : confirmState.nextActive
      ? t$("SuperAdmin.Business.confirm.activateLabel")
      : t$("SuperAdmin.Business.confirm.deactivateLabel");

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-blue rounded-full p-3 mr-4">
              <MdBusiness size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t$("SuperAdmin.Business.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t$("SuperAdmin.Business.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t$("SuperAdmin.Business.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {canAdd && (
              <Button
                text={t$("SuperAdmin.Business.addButton")}
                onClick={onAdd}
                className="mb-2 h-10 px-6 !bg-[#003EBF] text-white"
              />
            )}
          </div>

          {canExport && (
            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.tenant"
                userId={Number(localStorage.getItem("userId")) || 1}
                fields={["name", "institution_type", "institution_code", "registration_number", "email", "phone", "city"]}
                options={["csv", "excel", "pdf", "print"]}
                tableRef={tableRef}
              />
            </div>
          )}
        </Flex>

        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
            <CustomTable
              columns={columns}
              data={data}
              loading={loading}
              pagination={pagination}
              totalItems={total}
              onPaginationChange={setPagination}
              onSort={handleSort}
              defaultSort={sortConfig || undefined}
              className="min-w-[1000px] w-full"
              maxHeight="600px"
            />
          </div>
        </div>
      </section>
      <ConfirmModal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, type: "delete" })}
        onConfirm={handleConfirm}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        cancelLabel={t$("SuperAdmin.Business.confirm.cancelLabel")}
        type={confirmState.type === "delete" ? "delete" : "save"}
      />
    </Stack>
  );
}