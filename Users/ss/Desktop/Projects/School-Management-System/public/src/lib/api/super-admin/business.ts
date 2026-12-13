import { trytonApiCall } from "@/lib/utils";

// Create Business (Tenant)
export async function createBusiness(business: Record<string, unknown>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.create",
    id: 1,
    params: [
      [business],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Fetch Businesses (Tenants)
export async function fetchBusinesses() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.search_read",
    id: 2,
    params: [
      [],      // domain
      0,  // offset
      null, // limit
      null, // order
      [
        "id", "name", "institution_type", "institution_code", "registration_number", "email", "phone", "alternate_phone", "website", "address", "city", "province", "postal_code", "municipality", "is_active"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Update Business (Tenant)
export async function updateBusiness(id: number, updates: Record<string, unknown>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.write",
    id: 3,
    params: [
      [id],
      updates,
      {}
    ]
  };
  return trytonApiCall(body);
}

// Delete Business (Tenant)
export async function deleteBusiness(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.delete",
    id: 4,
    params: [
      [id],
      {
        "is_active": false
      },{}
    ]
  };
  return trytonApiCall(body);
}
export async function fetchInstitutionsByTenant(tenantId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.institution.search_read",
    id: 2,
    params: [
      [["tenant", "=", tenantId]],
      0,
      null,
      null,
      ["id", "name", "tenant"],
      {}
    ],
  };
  return trytonApiCall(body);
}
