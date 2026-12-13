import { trytonApiCall, showSuccessToast } from "@/lib/utils";

// === Admin APIs ===

export type AdminPermissionsAction = "create" | "write";

export interface AdminPermissionsApiModule {
  model: string;
  permissions: Record<string, boolean>;
  id?: number;
}

export type AdminPermissionsMany2ManyCommand =
  | ["create", AdminPermissionsApiModule[]]
  | ["write", number[], Pick<AdminPermissionsApiModule, "permissions">];

export type AdminPermissionsApiPayload = AdminPermissionsMany2ManyCommand[];

export type AdminPermissionsArrayPayload = AdminPermissionsApiModule[];

export interface Admin {
  id: number;
  name: string;
  email: string;
  phone?: string;
  date_joined?: string;
  active?: boolean;
  permissions?: AdminPermissionsApiPayload;
  "permissions."?: AdminPermissionsArrayPayload;
}

export interface AdminCreatePayload {
  name: string;
  email: string;
  phone?: string;
  permissions?: AdminPermissionsApiPayload;
}

export type AdminUpdatePayload = Partial<Omit<Admin, "id" | "date_joined">> & {
  permissions?: AdminPermissionsApiPayload;
};

const FIELDS: (keyof Admin | string)[] = [
  "id",
  "name",
  "email",
  "phone",
  "date_joined",
  "active",
  "permissions.model",
  "permissions.permissions",
  "permissions.id"
];

export async function fetchAdmins(
  domain: any[] = [],
  offset = 0,
  limit = 10,
  fields: string[] = FIELDS as string[]
): Promise<Admin[]> {
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.search_read",
    id: 101,
    params: [domain, offset, limit, [["id", "DESC"]], fields, {"active_test": false}],
  };
  const res = await trytonApiCall(body);
  if (Array.isArray(res)) return res as Admin[];
  if (Array.isArray((res as any)?.result)) return (res as any).result as Admin[];
  return [];
}

export async function countAdmins(domain: any[] = []): Promise<number> {
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.search_count",
    id: 102,
    params: [domain, {"active_test": false}],
  };
  const res = await trytonApiCall(body);
  if (typeof res === "number") return res;
  return (res as any)?.result || 0;
}

type SuccessToastOptions = {
  successMessage?: string | null;
};

export async function createAdmin(payload: AdminCreatePayload, options: SuccessToastOptions = {}) {
  const cleanedPayload = Object.fromEntries(
    Object.entries(payload as Record<string, any>).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  ) as AdminCreatePayload;
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.create",
    id: 101,
    params: [[cleanedPayload], {}],
  };
  console.log("this is cleaned body going in api call: ", body);
  const res = await trytonApiCall(body);
  const asAny = res as any;
  if (asAny?.error || (typeof asAny?.code === "number" && asAny.code >= 400)) {
    const details = asAny?.data?.details || asAny?.error?.message || asAny?.message || "Failed to create admin";
    throw new Error(details);
  }
  const message = options.successMessage;
  if (message === null) {
    // skip toast
  } else if (typeof message === "string") {
    showSuccessToast(message);
  } else {
    showSuccessToast("Admin created successfully");
  }
  return res;
}

export async function updateAdmin(
  id: number,
  updates: AdminUpdatePayload,
  options: SuccessToastOptions = {}
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.write",
    id: 104,
    params: [[id], updates, {}],
  };
  const res = await trytonApiCall(body);
  const asAny = res as any;
  if (asAny?.error || (typeof asAny?.code === "number" && asAny.code >= 400)) {
    const details = asAny?.data?.details || asAny?.error?.message || asAny?.message || "Failed to update admin";
    throw new Error(details);
  }
  const message = options.successMessage;
  if (message === null) {
    // skip toast
  } else if (typeof message === "string") {
    showSuccessToast(message);
  } else {
    showSuccessToast("Admin updated successfully");
  }
  return res;
}

export async function deleteAdmin(id: number, options: SuccessToastOptions = {}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.delete",
    id: 105,
    params: [[id], {}],
  };
  const res = await trytonApiCall(body);
  const asAny = res as any;
  if (asAny?.error || (typeof asAny?.code === "number" && asAny.code >= 400)) {
    const details = asAny?.data?.details || asAny?.error?.message || asAny?.message || "Failed to delete admin";
    throw new Error(details);
  }
  const message = options.successMessage;
  if (message === null) {
    // skip toast
  } else if (typeof message === "string") {
    showSuccessToast(message);
  } else {
    showSuccessToast("Admin deleted successfully");
  }
  return res;
}

export async function fetchAdminById(id: number, fields: string[] = FIELDS as string[]): Promise<Admin | null> {
  const body = {
    jsonrpc: "2.0",
    method: "model.product.admin.read",
    id: 106,
    params: [[id], fields, {}],
  };
  const res = await trytonApiCall(body);
  if (Array.isArray(res) && res.length) return res[0] as Admin;
  if (Array.isArray((res as any)?.result) && (res as any).result.length) return (res as any).result[0] as Admin;
  return null;
}
