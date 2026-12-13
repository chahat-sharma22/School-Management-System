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
import { showErrorToast } from "@/lib/utils";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { MdAdminPanelSettings } from "react-icons/md";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Tooltip from "@mui/material/Tooltip";
import Switch from "@mui/material/Switch";
import { useTranslation } from "react-i18next";
import {
  fetchAdmins,
  countAdmins,
  deleteAdmin,
  updateAdmin,
  createAdmin,
  Admin,
  AdminCreatePayload,
  AdminPermissionsAction,
} from "@/shared/services/super-admin/admins";
import AdminModal from "./AdminModal";
import PermissionsModal, {
  PermissionsState,
  transformPermissionsForApi,
  permissionsPayloadToState,
  createEmptyPermissionsState,
} from "./PermissionsModal";
import { getModuleActionsByModule } from "@/components/layout/sidebar/sidebarUtils";

type AdminRow = Admin;

const FIELDS: (keyof AdminRow | string)[] = [
  "id",
  "name",
  "email",
  "phone",
  "date_joined",
  "active"
];

const createEmptyAdminForm = (): AdminCreatePayload => ({
  name: "",
  email: "",
  phone: "",
});

type TrytonDate = {
  __class__?: string;
  year?: number;
  month?: number;
  day?: number;
};

const pad = (value: number | string): string => value.toString().padStart(2, "0");

const formatTrytonDate = (value: unknown): string | undefined => {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const { __class__, year, month, day } = value as TrytonDate;
    if (__class__ === "date" && typeof year === "number" && typeof month === "number" && typeof day === "number") {
      return `${year}-${pad(month)}-${pad(day)}`;
    }
  }
  return undefined;
};
export default function AdminsPage(): React.JSX.Element {
  const { t: t$ } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const searchQueryRef = useRef("");
  const tableRef = useRef<HTMLDivElement>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<number | null>(null);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [adminFormDraft, setAdminFormDraft] = useState<AdminCreatePayload>(() => createEmptyAdminForm());
  const [permissionsDraft, setPermissionsDraft] = useState<PermissionsState>(() => createEmptyPermissionsState());
  const [permissionsAction, setPermissionsAction] = useState<AdminPermissionsAction>("create");
  const [permissionsSubmitting, setPermissionsSubmitting] = useState(false);
  const closingDueToNextRef = useRef(false);
  searchQueryRef.current = searchQuery;
  const moduleActions = useMemo(() => getModuleActionsByModule("Product Admin"), []);
  const canAdd = moduleActions.includes("ADD");
  const canEdit = moduleActions.includes("EDIT");
  const canExport = moduleActions.includes("EXPORT");
  const canChangeStatus = moduleActions.includes("CHANGE_STATUS");
  
  const [confirmState, setConfirmState] = useState<{ open: boolean; type: "delete" | "toggle"; row?: AdminRow; nextActive?: boolean }>(
    { open: false, type: "delete" }
  );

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
      ["email", "ilike", `%${q}%`],
      ["phone", "ilike", `%${q}%`],
    ];
  }, []);

  const fetchList = useCallback(
    async (offset: number, limit: number) => {
      setLoading(true);
      try {
        const domain = buildDomain();
        const [list, count] = await Promise.all([
          fetchAdmins(domain, offset, limit, FIELDS as string[]),
          countAdmins(domain),
        ]);
        let userEmail;
        let productRole;
        try{
          userEmail = localStorage.getItem("userEmail");
          productRole = localStorage.getItem("productRole");
        } catch{
          console.warn("userEmail not found")
        }

        const filteredList =
          userEmail && productRole === "Product Admin"
            ? list.filter((rec) => rec.email !== userEmail)
            : list;

        setData(filteredList);
        setTotal(count);
      } catch (error) {
        console.error("Failed to fetch admins:", error);
      } finally {
        setLoading(false);
      }
    },
    [buildDomain]
  );

  useEffect(() => {
    fetchList((pagination.page - 1) * pagination.limit, pagination.limit);
  }, [fetchList, pagination]);

  const handleEdit = useCallback(
    (row: AdminRow) => {
      setPermissionsAction("write");
      setPermissionsSubmitting(false);
      setPermissionsDraft(createEmptyPermissionsState());
      setAdminFormDraft({
        name: row.name || "",
        email: row.email || "",
        phone: row.phone || "",
      });
      setEditingAdminId(row.id);
      closingDueToNextRef.current = false;
      setPermissionsModalOpen(false);
      setModalOpen(true);
    },
    []
  );

  const columns = useMemo(
    () => [
      {
        header: t$("SuperAdmin.Admins.columns.name"),
        accessor: "name",
        width: "220px",
        minWidth: "180px",
        cell: (_: any, row: AdminRow) => <div className="text-sm">{row.name}</div>,
      },
      {
        header: t$("SuperAdmin.Admins.columns.email"),
        accessor: "email",
        width: "220px",
        minWidth: "180px",
        cell: (_: any, row: AdminRow) => <div className="text-sm">{row.email}</div>,
      },
      {
        header: t$("SuperAdmin.Admins.columns.phone"),
        accessor: "phone",
        width: "160px",
        minWidth: "140px",
        cell: (_: any, row: AdminRow) => <div className="text-sm">{row.phone || "-"}</div>,
      },
      {
        header: t$("SuperAdmin.Admins.columns.dateJoined"),
        accessor: "date_joined",
        width: "160px",
        minWidth: "140px",
        cell: (_: any, row: AdminRow) => (
          <div className="text-sm">
            {row.date_joined
              ? typeof row.date_joined === "string"
                ? row.date_joined
                : formatTrytonDate(row.date_joined) || "-"
              : "-"}
          </div>
        ),
      },
      {
        header: t$("SuperAdmin.Admins.columns.active"),
        accessor: "active",
        width: "100px",
        minWidth: "80px",
        align: "center" as const,
        cell: (_: any, row: AdminRow) => (
          <div className="text-sm">
            {row.active ? t$("SuperAdmin.Admins.activeStatus.yes") : t$("SuperAdmin.Admins.activeStatus.no")}
          </div>
        ),
      },
      {
        header: t$("SuperAdmin.Admins.columns.action"),
        accessor: "action",
        width: "180px",
        minWidth: "160px",
        align: "left" as const,
        cell: (_: any, row: AdminRow) => (
          <div className="flex items-center gap-4">
            {canEdit && (
              <button
                title={t$("SuperAdmin.Admins.actions.edit")}
                onClick={() => handleEdit(row)}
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
                  row.active
                    ? t$("SuperAdmin.Admins.activeStatus.deactivateTooltip")
                    : t$("SuperAdmin.Admins.activeStatus.activateTooltip")
                }
              >
                <Switch
                  checked={!!row.active}
                  onChange={() => setConfirmState({ open: true, type: "toggle", row, nextActive: !row.active })}
                  disabled={loading}
                />
              </Tooltip>
            )}
          </div>
        ),
      },
    ],
    [canChangeStatus, canEdit, handleEdit, loading, t$]
  );

  const handleSort = (cfg: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(cfg);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleAdminLoaded = (admin: Admin) => {
    setAdminFormDraft({
      name: admin.name || "",
      email: admin.email || "",
      phone: admin.phone || "",
    });
    setPermissionsDraft(permissionsPayloadToState(admin.permissions ?? admin["permissions."]));
  };

  const onAdd = () => {
    setEditingAdminId(null);
    setAdminFormDraft(createEmptyAdminForm());
    setPermissionsDraft(createEmptyPermissionsState());
    setPermissionsAction("create");
    closingDueToNextRef.current = false;
    setPermissionsModalOpen(false);
    setModalOpen(true);
  };

  const handleModalSuccess = () => {
    fetchList((pagination.page - 1) * pagination.limit, pagination.limit);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    if (closingDueToNextRef.current) {
      closingDueToNextRef.current = false;
      return;
    }
    setEditingAdminId(null);
    setPermissionsModalOpen(false);
    setAdminFormDraft(createEmptyAdminForm());
    setPermissionsDraft(createEmptyPermissionsState());
    setPermissionsAction("create");
    setPermissionsSubmitting(false);
  };

  const handleAdminNext = (data: AdminCreatePayload) => {
    closingDueToNextRef.current = true;
    setAdminFormDraft(data);
    setPermissionsAction(editingAdminId ? "write" : "create");
    setPermissionsModalOpen(true);
  };

  const handlePermissionsBack = (data: PermissionsState) => {
    setPermissionsDraft(data);
    setPermissionsSubmitting(false);
    setPermissionsModalOpen(false);
    setModalOpen(true);
  };

  const handlePermissionsClose = () => {
    setPermissionsSubmitting(false);
    setPermissionsModalOpen(false);
    setAdminFormDraft(createEmptyAdminForm());
    setPermissionsDraft(createEmptyPermissionsState());
    setPermissionsAction("create");
    setEditingAdminId(null);
  };

  const handlePermissionsSubmit = async (data: PermissionsState) => {
    if (permissionsSubmitting) return;
    if (!adminFormDraft.name || !adminFormDraft.email) {
      showErrorToast(
        permissionsAction === "create"
          ? t$("SuperAdmin.Admins.errors.createFailed")
          : t$("SuperAdmin.Admins.errors.updateFailed"),
        t$("SuperAdmin.Admins.errors.missingDetails")
      );
      return;
    }

    setPermissionsDraft(data);
    setPermissionsSubmitting(true);
    try {
      const permissionsPayload = transformPermissionsForApi(data, permissionsAction);

      if (permissionsAction === "create") {
        const payload = {
          name: adminFormDraft.name,
          email: adminFormDraft.email,
          phone: adminFormDraft.phone || undefined,
          permissions: permissionsPayload,
        };
        await createAdmin(payload, {
          successMessage: t$("SuperAdmin.Admins.toast.createSuccess"),
        });
      } else if (permissionsAction === "write" && editingAdminId) {
        const payload = {
          name: adminFormDraft.name,
          email: adminFormDraft.email,
          phone: adminFormDraft.phone || undefined,
          permissions: permissionsPayload,
        };
        await updateAdmin(editingAdminId, payload, {
          successMessage: t$("SuperAdmin.Admins.toast.updateSuccess"),
        });
      } else {
        throw new Error("Missing admin identifier for update.");
      }

      handleModalSuccess();
      setPermissionsModalOpen(false);
      setAdminFormDraft(createEmptyAdminForm());
      setPermissionsDraft(createEmptyPermissionsState());
      setPermissionsAction("create");
      setEditingAdminId(null);
    } catch (error: any) {
      console.error("Failed to save admin:", error);
      const errorMessage = typeof error?.message === "string" ? error.message : undefined;
      showErrorToast(
        permissionsAction === "create"
          ? t$("SuperAdmin.Admins.errors.createFailed")
          : t$("SuperAdmin.Admins.errors.updateFailed"),
        errorMessage
      );
    } finally {
      setPermissionsSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    const { type, row, nextActive } = confirmState;
    if (!row) return setConfirmState({ open: false, type: "delete" });
    setLoading(true);
    try {
      if (type === "delete") {
        await deleteAdmin(row.id, {
          successMessage: t$("SuperAdmin.Admins.toast.deleteSuccess"),
        });
      } else if (type === "toggle") {
        await updateAdmin(
          row.id,
          { active: nextActive },
          {
            successMessage: nextActive
              ? t$("SuperAdmin.Admins.toast.activateSuccess")
              : t$("SuperAdmin.Admins.toast.deactivateSuccess"),
          }
        );
      }
      // refresh list on success
      await fetchList((pagination.page - 1) * pagination.limit, pagination.limit);
    } catch (error) {
      console.error("Failed to perform action:", error);
    } finally {
      // always close confirmation once API responds
      setConfirmState({ open: false, type: "delete" });
      setLoading(false);
    }
  };

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-blue rounded-full p-3 mr-4">
              <MdAdminPanelSettings size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t$("SuperAdmin.Admins.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t$("SuperAdmin.Admins.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t$("SuperAdmin.Admins.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {canAdd && (
              <Button
                text={t$("SuperAdmin.Admins.addButton")}
                onClick={onAdd}
                className="mb-2 h-10 px-6 !bg-[#003EBF] text-white"
              />
            )}
            {canExport && (
              <div className="flex justify-end -ml-2 pb-2">
                <ExportMenu
                  model="product.admin"
                  userId={Number(localStorage.getItem("userId")) || 1}
                  fields={["name", "email", "phone", "date_joined", "active"]}
                  options={["csv", "excel", "pdf", "print"]}
                  tableRef={tableRef}
                  filters={buildDomain()}
                />
              </div>
            )}
          </div>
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
              pageSizeOptions={[5, 10, 20]}
            />
          </div>
        </div>
      </section>
      
      <AdminModal
        open={modalOpen}
        onClose={handleModalClose}
        onSuccess={handleModalSuccess}
        adminId={editingAdminId}
        initialData={adminFormDraft}
        onNext={handleAdminNext}
        onLoad={handleAdminLoaded}
      />

      <PermissionsModal
        open={permissionsModalOpen}
        onClose={handlePermissionsClose}
        onBack={handlePermissionsBack}
        onSubmit={handlePermissionsSubmit}
        initialData={permissionsDraft}
        submitting={permissionsSubmitting}
        action={permissionsAction}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, type: "delete" })}
        onConfirm={handleConfirm}
        title={
          confirmState.type === "delete"
            ? t$("SuperAdmin.Admins.confirm.deleteTitle")
            : confirmState.nextActive
            ? t$("SuperAdmin.Admins.confirm.activateTitle")
            : t$("SuperAdmin.Admins.confirm.deactivateTitle")
        }
        message={
          confirmState.type === "delete"
            ? t$("SuperAdmin.Admins.confirm.deleteMessage")
            : confirmState.nextActive
            ? t$("SuperAdmin.Admins.confirm.activateMessage")
            : t$("SuperAdmin.Admins.confirm.deactivateMessage")
        }
        confirmLabel={
          confirmState.type === "delete"
            ? t$("SuperAdmin.Admins.confirm.deleteLabel")
            : confirmState.nextActive
            ? t$("SuperAdmin.Admins.confirm.activateLabel")
            : t$("SuperAdmin.Admins.confirm.deactivateLabel")
        }
        cancelLabel={t$("SuperAdmin.Admins.confirm.cancelLabel")}
        type={confirmState.type === "delete" ? "delete" : "save"}
      />
    </Stack>
  );
}
