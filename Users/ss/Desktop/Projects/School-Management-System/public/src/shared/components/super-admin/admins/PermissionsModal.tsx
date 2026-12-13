"use client";

import React, { useEffect, useMemo, useState } from "react";
import Stack from "@mui/material/Stack";
import Modal from "@/shared/core/Modal";
import FormInput from "@/shared/core/FormInput";
import Button from "@/components/ui/Button";
import type { AdminPermissionsAction, AdminPermissionsApiModule, AdminPermissionsApiPayload, AdminPermissionsArrayPayload } from "@/shared/services/super-admin/admins";
import { useTranslation } from "react-i18next";

const MODULES = [
  { key: "businesses" },
  { key: "admins" },
] as const;

const PERMISSIONS = [
  { key: "view" },
  { key: "add" },
  { key: "edit" },
  // { key: "delete" },
  { key: "changeStatus" },
  { key: "export" },
] as const;

type ModuleKey = (typeof MODULES)[number]["key"];
type PermissionKey = (typeof PERMISSIONS)[number]["key"];
const DEPENDENT_PERMISSIONS: PermissionKey[] = ["add", "edit", "changeStatus", "export"];

type ModulePermissionsState = {
  id?: number;
  permissions: Record<PermissionKey, boolean>;
};

export type PermissionsState = Record<ModuleKey, ModulePermissionsState>;

export const createEmptyPermissionsState = (): PermissionsState =>
  MODULES.reduce((acc, moduleItem) => {
    acc[moduleItem.key] = {
      id: undefined,
      permissions: PERMISSIONS.reduce((permissionAcc, permissionItem) => {
        permissionAcc[permissionItem.key] = false;
        return permissionAcc;
      }, {} as Record<PermissionKey, boolean>),
    };
    return acc;
  }, {} as PermissionsState);

interface PermissionsModalProps {
  open: boolean;
  onClose: () => void;
  onBack: (data: PermissionsState) => void;
  onSubmit: (data: PermissionsState) => void;
  initialData?: PermissionsState;
  submitting?: boolean;
  action?: AdminPermissionsAction;
}

const MODULE_API_MODEL_MAP: Record<ModuleKey, string> = {
  businesses: "business",
  admins: "product admin",
};

const MODEL_TO_MODULE_KEY_MAP = Object.entries(MODULE_API_MODEL_MAP).reduce((acc, [moduleKey, model]) => {
  acc[model] = moduleKey as ModuleKey;
  return acc;
}, {} as Record<string, ModuleKey>);

const PERMISSION_API_KEY_MAP: Record<PermissionKey, string> = {
  view: "VIEW",
  add: "ADD",
  edit: "EDIT",
  changeStatus: "CHANGE_STATUS",
  export: "EXPORT",
};

const API_PERMISSION_KEY_MAP: Record<string, PermissionKey> = Object.entries(PERMISSION_API_KEY_MAP).reduce((acc, [permissionKey, apiKey]) => {
  acc[apiKey] = permissionKey as PermissionKey;
  return acc;
}, {} as Record<string, PermissionKey>);

const MODULE_PERMISSION_OVERRIDES: Partial<Record<ModuleKey, Partial<Record<PermissionKey, string>>>> = {};

const MODULE_PERMISSION_OVERRIDE_INVERSE: Partial<Record<ModuleKey, Record<string, PermissionKey>>> = {};

type AdminPermissionsFlatPayload = AdminPermissionsApiModule[];

const buildModulePayload = (moduleKey: ModuleKey, permissionsState: ModulePermissionsState) => {
  const overrides = MODULE_PERMISSION_OVERRIDES[moduleKey] || {};

  const transformedPermissions = Object.entries(permissionsState.permissions).reduce((acc, [rawPermissionKey, value]) => {
    const permissionKey = rawPermissionKey as PermissionKey;
    const apiPermissionKey = overrides[permissionKey] ?? PERMISSION_API_KEY_MAP[permissionKey];
    if (apiPermissionKey) {
      acc[apiPermissionKey] = Boolean(value);
    }
    return acc;
  }, {} as Record<string, boolean>);

  return {
    model: MODULE_API_MODEL_MAP[moduleKey],
    permissions: transformedPermissions,
    id: permissionsState.id,
  };
};

export const transformPermissionsForApi = (
  permissions: PermissionsState,
  action: AdminPermissionsAction = "create"
): AdminPermissionsApiPayload => {
  if (action === "create") {
    const modulesPayload = MODULES.map(({ key: moduleKey }) => {
      const moduleState = permissions[moduleKey];
      const { id: _id, ...modulePayload } = buildModulePayload(moduleKey, moduleState);
      return modulePayload;
    });
    return modulesPayload.length ? [["create", modulesPayload]] : [];
  }

  const commands: AdminPermissionsApiPayload = [];

  MODULES.forEach(({ key: moduleKey }) => {
    const moduleState = permissions[moduleKey];
    const payload = buildModulePayload(moduleKey, moduleState);

    if (moduleState.id) {
      commands.push(["write", [moduleState.id], { permissions: payload.permissions }]);
    } else {
      const { id: _id, ...createPayload } = payload;
      commands.push(["create", [createPayload]]);
    }
  });

  return commands;
};

const extractModulesPayload = (
  payload?: AdminPermissionsApiPayload | AdminPermissionsArrayPayload | AdminPermissionsFlatPayload | null
): AdminPermissionsFlatPayload | null => {
  if (!payload) return null;

  if (Array.isArray(payload) && payload.length) {
    const modulesAccumulator: AdminPermissionsFlatPayload = [];

    payload.forEach((entry) => {
      if (Array.isArray(entry)) {
        const [commandOrAction, arg1] = entry as unknown[];

        if (typeof commandOrAction === "string") {
          if (commandOrAction === "create" && Array.isArray(arg1)) {
            modulesAccumulator.push(...(arg1 as AdminPermissionsFlatPayload));
          }
          return;
        }

        if (Array.isArray(arg1)) {
          modulesAccumulator.push(...(arg1 as AdminPermissionsFlatPayload));
          return;
        }
      } else if (entry && typeof entry === "object") {
        modulesAccumulator.push(entry as AdminPermissionsApiModule);
      }
    });

    if (modulesAccumulator.length) {
      return modulesAccumulator;
    }
  }

  if (Array.isArray(payload) && payload.length && typeof payload[0] === "object") {
    return payload as AdminPermissionsFlatPayload;
  }

  return null;
};

export const permissionsPayloadToState = (
  payload?: AdminPermissionsApiPayload | AdminPermissionsArrayPayload | AdminPermissionsFlatPayload | null
): PermissionsState => {
  const base = createEmptyPermissionsState();
  const modulesPayload = extractModulesPayload(payload);
  if (!modulesPayload) return base;

  modulesPayload.forEach((modulePayload) => {
    if (!modulePayload || typeof modulePayload !== "object") return;
    const moduleKey = MODEL_TO_MODULE_KEY_MAP[modulePayload.model];
    if (!moduleKey) return;

    base[moduleKey].id = modulePayload.id;

    const overrideInverse = MODULE_PERMISSION_OVERRIDE_INVERSE[moduleKey] || {};
    const moduleState = base[moduleKey].permissions;

    Object.entries(modulePayload.permissions || {}).forEach(([apiPermissionKey, value]) => {
      const permissionKey =
        (overrideInverse && overrideInverse[apiPermissionKey]) || API_PERMISSION_KEY_MAP[apiPermissionKey];
      if (!permissionKey) return;
      moduleState[permissionKey] = Boolean(value);
    });
  });

  return base;
};

export default function PermissionsModal({
  open,
  onClose,
  onBack,
  onSubmit,
  initialData,
  submitting,
  action = "create",
}: PermissionsModalProps) {
  const { t: t$ } = useTranslation();
  const computedInitialState = useMemo<PermissionsState>(() => {
    const base = createEmptyPermissionsState();
    if (!initialData) return base;

    MODULES.forEach(({ key: moduleKey }) => {
      const moduleInitial = initialData[moduleKey];
      if (!moduleInitial) return;

      base[moduleKey].id = moduleInitial.id;

      PERMISSIONS.forEach(({ key: permissionKey }) => {
        base[moduleKey].permissions[permissionKey] = Boolean(moduleInitial.permissions?.[permissionKey]);
      });

      if (DEPENDENT_PERMISSIONS.some((key) => base[moduleKey].permissions[key])) {
        base[moduleKey].permissions.view = true;
      }
    });

    return base;
  }, [initialData]);

  const [permissions, setPermissions] = useState<PermissionsState>(computedInitialState);
  const hasAnyPermissionSelected = useMemo(
    () =>
      MODULES.some(({ key }) =>
        PERMISSIONS.some(({ key: permissionKey }) => permissions[key].permissions[permissionKey])
      ),
    [permissions]
  );

  useEffect(() => {
    if (!open) return;
    setPermissions(computedInitialState);
  }, [open, computedInitialState]);

  const updateModulePermission = (moduleKey: ModuleKey, permissionKey: PermissionKey, value: boolean) => {
    setPermissions((prev) => ({
      ...prev,
      [moduleKey]: (() => {
        const moduleState = prev[moduleKey];

        if (permissionKey === "view" && !value) {
          const hasDependentSelected = DEPENDENT_PERMISSIONS.some((key) => moduleState.permissions[key]);
          if (hasDependentSelected) {
            return moduleState;
          }
        }

        const updatedPermissions = {
          ...moduleState.permissions,
          [permissionKey]: value,
        };

        if (value && DEPENDENT_PERMISSIONS.includes(permissionKey)) {
          updatedPermissions.view = true;
        }

        return {
          ...moduleState,
          permissions: updatedPermissions,
        };
      })(),
    }));
  };

  const togglePermissionColumn = (permissionKey: PermissionKey, value: boolean) => {
    setPermissions((prev) => {
      const updated = { ...prev } as PermissionsState;
      MODULES.forEach(({ key }) => {
        const moduleState = updated[key];
        const nextPermissions = {
          ...moduleState.permissions,
          [permissionKey]: value,
        };

        if (permissionKey === "view" && !value) {
          const hasDependentSelected = DEPENDENT_PERMISSIONS.some((depKey) => nextPermissions[depKey]);
          if (hasDependentSelected) {
            nextPermissions.view = true;
          }
        }

        if (DEPENDENT_PERMISSIONS.includes(permissionKey)) {
          if (value) {
            nextPermissions.view = true;
          }
        }

        updated[key] = {
          ...moduleState,
          permissions: nextPermissions,
        };
      });
      return updated;
    });
  };

  const isPermissionColumnChecked = (permissionKey: PermissionKey): boolean =>
    MODULES.every(({ key }) => permissions[key].permissions[permissionKey]);

  const handleBack = () => {
    onBack(permissions);
  };

  const handleSubmit = () => {
    if (submitting) return;
    onSubmit(permissions);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t$("SuperAdmin.AdminPermissions.title")}
      subTitle={t$("SuperAdmin.AdminPermissions.subtitle")}
      width="max-w-3xl"
    >
      <Stack gap={4}>
        <div className="overflow-x-auto">
          <div className="min-w-[680px] rounded-lg border border-gray-200">
            <div className="grid grid-cols-[1fr_repeat(5,1fr)] items-center gap-2 bg-gray-100 px-4 py-3 text-sm font-medium text-gray-700">
              <div>{t$("SuperAdmin.AdminPermissions.table.module")}</div>
              {PERMISSIONS.map((permission) => (
                <div key={permission.key} className="flex items-center justify-left gap-1 uppercase">
                  {/* <FormInput
                    type="checkbox"
                    showLabel={false}
                    value={isPermissionColumnChecked(permission.key)}
                    onChange={(value) => togglePermissionColumn(permission.key, value as boolean)}
                  /> */}
                  <span>{t$(`SuperAdmin.AdminPermissions.permissions.${permission.key}`)}</span>
                </div>
              ))}
            </div>

            {MODULES.map((moduleItem, index) => (
              <div
                key={moduleItem.key}
                className={`grid grid-cols-[1fr_repeat(5,1fr)] items-center gap-2 px-4 py-4 text-sm ${
                  index !== MODULES.length - 1 ? "border-b border-gray-200" : ""
                }`}
              >
                <div className="font-medium text-gray-800">
                  {t$(`SuperAdmin.AdminPermissions.modules.${moduleItem.key}`)}
                </div>
                {PERMISSIONS.map((permission) => (
                  <div key={`${moduleItem.key}-${permission.key}`} className="flex justify-center">
                    <FormInput
                      type="checkbox"
                      showLabel={false}
                      value={permissions[moduleItem.key].permissions[permission.key]}
                      disabled={
                        permission.key === "view" &&
                        DEPENDENT_PERMISSIONS.some(
                          (dependentKey) => permissions[moduleItem.key].permissions[dependentKey]
                        )
                      }
                      onChange={(value) => updateModulePermission(moduleItem.key, permission.key, value as boolean)}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Button
            text={t$("SuperAdmin.AdminPermissions.buttons.back")}
            variant="outlined"
            onClick={handleBack}
            className="px-6"
          />
          <Stack direction="row" gap={2}>
            <Button
              text={t$("SuperAdmin.AdminPermissions.buttons.cancel")}
              variant="outlined"
              onClick={onClose}
              className="px-6"
            />
            <Button
              text={
                action === "write"
                  ? t$("SuperAdmin.AdminPermissions.buttons.update")
                  : t$("SuperAdmin.AdminPermissions.buttons.add")
              }
              onClick={handleSubmit}
              className="px-6 !bg-[#003EBF] text-white"
              disabled={!hasAnyPermissionSelected}
              loading={submitting}
              loadingText={t$("SuperAdmin.AdminPermissions.buttons.loading")}
            />
          </Stack>
        </Stack>
      </Stack>
    </Modal>
  );
}
