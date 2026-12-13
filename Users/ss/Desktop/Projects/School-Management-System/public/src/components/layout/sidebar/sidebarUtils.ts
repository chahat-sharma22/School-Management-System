// src/components/layout/sidebar/sidebarUtils.ts
import type { SidebarLink } from "./Sidebar";
import { buildSidebarFromPermissions } from "./sidebarLinks";
import { useTranslation } from "react-i18next";

export const getSidebarLinksByRole = async (_role: string, t: (key: string) => string): Promise<SidebarLink[]> => {
  const permJson = localStorage.getItem("userPermissions");
  if (!permJson) return [];

  try {
    const data = JSON.parse(permJson);
    const permissions = data?.[0]?.permissions ?? {};
    const role = data?.[0]?.["role."].name;
    return buildSidebarFromPermissions(permissions, role, t);
  } catch (e) {
    console.error("Failed to parse userPermissions:", e);
    return [];
  }
};

export function getModuleActions(moduleName: string, subModuleName: string): string[] {
  const permJson = localStorage.getItem("userPermissions");
  if (!permJson) {
    console.warn("No userPermissions found");
    return [];
  }

  try {
    const data = JSON.parse(permJson);
    const permissions = data?.[0]?.permissions;
    if (!permissions || !permissions[moduleName]) {
      console.warn(`No permissions found for module: ${moduleName}`);
      return [];
    }

    const subModules = permissions[moduleName];

    for (const sub of subModules) {
      const key = Object.keys(sub)[0];
      if (key === subModuleName) {
        const actions = sub[key] || [];
        return actions;
      }
    }

    console.warn(`No submodule "${subModuleName}" found under "${moduleName}"`);
    return [];
  } catch (error) {
    console.error("Error parsing permissions:", error);
    return [];
  }
}

export function getModuleActionsByModule(moduleName: string): string[] {
  const permJson = localStorage.getItem("userPermissions");
  if (!permJson) {
    console.warn("No userPermissions found");
    return [];
  }

  try {
    const data = JSON.parse(permJson);
    const modulePermissions = data?.[0]?.permissions?.[moduleName];

    if (!modulePermissions) {
      console.warn(`No permissions found for module: ${moduleName}`);
      return [];
    }

    if (!Array.isArray(modulePermissions)) {
      console.warn(`Permissions for module "${moduleName}" are not in expected format.`);
      return [];
    }

    const actions = modulePermissions.filter((item: unknown): item is string => typeof item === "string");
    if (actions.length === 0) {
      console.warn(`No direct actions found for module: ${moduleName}`);
    }

    return actions;
  } catch (error) {
    console.error("Error parsing permissions:", error);
    return [];
  }
}
