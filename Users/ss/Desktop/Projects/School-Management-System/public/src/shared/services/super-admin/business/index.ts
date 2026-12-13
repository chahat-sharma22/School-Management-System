import { trytonApiCall, showSuccessToast } from "@/lib/utils";

// ==== Super Admin Business API services ====

export interface Tenant {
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
  currency?: string;
  currency_symbol?: string;
  timezone?: string;
  session_name?: string;
  start_date?: string | { year: number; month: number; day: number };
  end_date?: string | { year: number; month: number; day: number };
}

export type TenantCreatePayload = Omit<Tenant, "id" | "is_active"> & { is_active?: boolean };
export type TenantUpdatePayload = Partial<Omit<Tenant, "id">>;

export async function fetchTenants(
  domain: any[] = [],
  offset = 0,
  limit = 10,
  fields: string[] = [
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
    "currency",
    "currency_symbol",
    "timezone",
    "academic_year.name",
    "academic_year.start_date",
    "academic_year.end_date",
  ]
): Promise<Tenant[]> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.search_read",
    id: 101,
    params: [domain, offset, limit, [["id", "DESC"]], fields, {}],
  };
  const res = await trytonApiCall(body);
  if (Array.isArray(res)) return res as Tenant[];
  if (Array.isArray((res as any)?.result)) return (res as any).result as Tenant[];
  return [];
}

export async function countTenants(domain: any[] = []): Promise<number> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.search_count",
    id: 102,
    params: [domain, {}],
  };
  const res = await trytonApiCall(body);
  if (typeof res === "number") return res;
  return (res as any)?.result || 0;
}

export async function createTenant(payload: TenantCreatePayload) {
  const cleanedPayload = Object.fromEntries(
    Object.entries(payload as Record<string, any>).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  ) as TenantCreatePayload;
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.create_tenant",
    id: 103,
    params: [[cleanedPayload], {}],
  };
  const res = await trytonApiCall(body);
  const asAny = res as any;
  if (asAny?.error || (typeof asAny?.code === "number" && asAny.code >= 400)) {
    const details = asAny?.data?.details || asAny?.error?.message || asAny?.message || "Failed to create tenant";
    throw new Error(details);
  }
  return res;
}

export async function updateTenant(id: number, updates: TenantUpdatePayload) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.write",
    id: 104,
    params: [[id], updates, {}],
  };
  return trytonApiCall(body);
}

export async function deleteTenant(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.delete",
    id: 105,
    params: [[id], {}],
  };
  const res = await trytonApiCall(body);
  // API may return null/true on successful delete; normalize and notify
  if (res === null || res === true) {
    showSuccessToast("Tenant deleted successfully");
    return { success: true } as const;
  }
  showSuccessToast("Tenant deleted successfully");
  return res;
}

export async function fetchTenantById(id: number, fields: string[] = [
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
  "currency",
  "currency_symbol",
  "timezone",
  "academic_year.name",
  "academic_year.start_date",
  "academic_year.end_date",
]) : Promise<Tenant | null> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.read",
    id: 106,
    params: [[id], fields, {}],
  };
  const res = await trytonApiCall(body);
  if (Array.isArray(res) && res.length) return res[0] as Tenant;
  if (Array.isArray((res as any)?.result) && (res as any).result.length) return (res as any).result[0] as Tenant;
  return null;
}


