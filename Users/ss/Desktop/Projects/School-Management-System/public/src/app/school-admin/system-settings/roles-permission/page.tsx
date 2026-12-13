"use client";

import React, { useState, useEffect, useRef } from "react";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import Flex from "@/components/ui/Flex";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ExportMenu from "@/components/ui/ExportMenu";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { createRole, listRoles, updateRole, deleteRole } from "@/lib/api/human-resource/roles";
import { RiProfileFill } from "react-icons/ri";
import Toast from "@/components/ui/Toast";
import { toast } from "react-hot-toast";
import { FaUserTie } from "react-icons/fa6";
import { getCurrentTenantId } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function RolesPermissionPage() {
  const { t } = useTranslation();
  const [roleName, setRoleName] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editRoleName, setEditRoleName] = useState("");
  const [roles, setRoles] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchRoles = async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await listRoles();
        if (Array.isArray(res)) {
          setRoles([...res].sort((a, b) => b.id - a.id));
        } else if (res && res.result && Array.isArray(res.result)) {
          setRoles([...res.result].sort((a, b) => b.id - a.id));
        } else {
          setRoles([]);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : t("rolesPermission.error"));
      } finally {
        setLoading(false);
      }
    };
    fetchRoles();
  }, [t]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;

    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }

    return filters;
  };

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (roleName.trim() === "") return;
    setLoading(true);
    setError(null);
    try {
      await createRole({ name: roleName });
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("rolesPermission.toast.addSuccess")}
          subText={roleName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setRoleName("");
      await listRoles();
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t("rolesPermission.toast.addError"));
      toast.custom((tItem) => (
        <Toast type="error" message={t("rolesPermission.toast.addError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (idx: number): Promise<void> => {
    const id = roles[idx].id;
    if (!confirm(t("rolesPermission.confirmDelete"))) return;

    setLoading(true);
    setError(null);
    try {
      await deleteRole(id);
      toast.custom((tItem) => (
        <Toast
          type="warning"
          message={t("rolesPermission.toast.deleteSuccess")}
          subText={roles[idx].name}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await listRoles();
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t("rolesPermission.toast.deleteError"));
      toast.custom((tItem) => (
        <Toast type="error" message={t("rolesPermission.toast.deleteError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (idx: number): void => {
    setEditIndex(idx);
    setEditRoleName(roles[idx].name);
  };

  const handleEditSave = async (idx: number): Promise<void> => {
    const id = roles[idx].id;
    setLoading(true);
    setError(null);
    try {
      await updateRole(id, { name: editRoleName });
      setEditIndex(null);
      setEditRoleName("");
      toast.custom((tItem) => (
        <Toast
          type="success"
          message={t("rolesPermission.toast.updateSuccess")}
          subText={editRoleName}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await listRoles();
    } catch (e: any) {
      setError(e instanceof Error ? e.message : t("rolesPermission.toast.updateError"));
      toast.custom((tItem) => (
        <Toast type="error" message={t("rolesPermission.toast.updateError")} onClose={() => toast.dismiss(tItem.id)} />
      ));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: t("rolesPermission.fieldLabel"),
      accessor: "name",
      cell: (_: unknown, row: { id: number; name: string }) => {
        const rowIndex = roles.findIndex((r) => r.id === row.id);
        return editIndex === rowIndex ? (
          <Input value={editRoleName} onChange={(e) => setEditRoleName(e.target.value)} className="w-32 text-center" />
        ) : (
          <div className="text-sm capitalize">{row.name}</div>
        );
      }
    }
  ];

  return (
    <Stack gap={6}>
      <div ref={tableRef} className="table-print-container">
        <CommonTable
          subTitle={t("rolesPermission.subTitle")}
          icon={<FaUserTie />}
          columns={columns}
          data={roles}
          title={t("rolesPermission.title")}
          titleRight={
            <FormField className="w-14">
              <div className="flex items-center justify-between">
                <span>
                  <ExportMenu
                    model="school.role"
                    userId={Number(localStorage.getItem("userId")) || 1}
                    fields={["name"]}
                    options={["csv", "excel", "pdf", "print"]}
                    tableRef={tableRef}
                    filters={buildExportFilters()}
                    disabled={loading || roles.length === 0}
                  />
                </span>
              </div>
            </FormField>
          }
        />
      </div>
      {loading && <div className="text-center text-gray-500">{t("rolesPermission.loading")}</div>}
      {error && <div className="text-center text-red-500">{error}</div>}
    </Stack>
  );
}
