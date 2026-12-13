// ==== Array of methods to skip tenant injection ====
const skipTenantMethods = [
  "common.db.login",
  "model.school.role.search_read",
  "model.school.role.create",
  "model.school.tenant.create",
  "model.school.tenant.search_read",
  "model.school.tenant.search_count",
  "model.school.user_tenant_rel.search_read"
];

/**
 * Injects tenant filter or field into Tryton payloads.
 * - For search_read / read → adds ["tenant", "=", tenantId] in filters
 * - For create → adds tenant: tenantId in record(s)
 *
 * @param payload - The raw Tryton payload
 * @param tenantId - The current tenant ID
 * @returns Modified payload (or original if skipped)
 */
export function injectTenantId(payload: any, tenantId?: number | null) {
  if (!tenantId) return payload;
  if (!payload || typeof payload !== "object") return payload;
  if (!payload.method || typeof payload.method !== "string") return payload;

  const method = payload.method.toLowerCase();

  // ✅ Skip tenant injection for global/system APIs
  const shouldSkipTenant = skipTenantMethods.some(
    (m) => method === m.toLowerCase()
  );
  if (shouldSkipTenant) return payload;

  // ✅ Identify method type
  const isSearchRead = method.endsWith(".search_read");
  const isSearch = method.endsWith(".search");
  const isRead = method.endsWith(".read");
  const isCreate = method.endsWith(".create");
  const isSearchCount = method.endsWith(".search_count");

  const params = Array.isArray(payload.params) ? payload.params : [];

  // === Case 1: search_read / read → inject tenant filter ===
  if (isSearchRead || isSearchCount || isSearch) {
    const filters = Array.isArray(params[0]) ? params[0] : [];
    const hasTenant = filters.some(
      (f) => Array.isArray(f) && f[0] === "tenant"
    );

    // if (!hasTenant) {
    //   filters.unshift(["tenant", "=", tenantId]);
    // }

    if (!hasTenant) {
      const tenantFilter = ["tenant", "=", tenantId];
  
      // ✅ If "AND" appears in filters, put tenant filter after it
      if (filters.includes("AND")) {
        const andIndex = filters.indexOf("AND");
        // Insert tenant filter right after the "AND"
        filters.splice(andIndex + 1, 0, tenantFilter);
      } else {
        // ✅ Normal case — just unshift it
        filters.unshift(tenantFilter);
      }
    }

    params[0] = filters;
    payload.params = params;
  }

  // === Case 2: create → inject tenant field in record(s) ===
  else if (isCreate) {
    const records = Array.isArray(params[0]) ? params[0] : [];

    const updatedRecords = records.map((record) => {
      if (record && typeof record === "object" && !("tenant" in record)) {
        return { ...record, tenant: tenantId };
      }
      return record;
    });

    params[0] = updatedRecords;
    payload.params = params;
  }

  return payload;
}
