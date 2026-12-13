import { trytonApiCall } from "@/lib/utils";

const sanitizeEmptyStrings = (value: any): any => {
  if (value === "") {
    return null;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeEmptyStrings(item));
  }

  if (value && typeof value === "object" && !(value instanceof File)) {
    return Object.keys(value).reduce((acc, key) => {
      acc[key] = sanitizeEmptyStrings(value[key]);
      return acc;
    }, {} as Record<string, any>);
  }

  return value;
};

// === Fetch all branches of the tenant ===
export async function fetchTenants(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  // Get userId from localStorage
  const userId = localStorage.getItem("userId");
  
  // Build domain - always include user filter, then add additional domain filters
  const baseDomain = userId ? [["user", "=", Number(userId)]] : [];
  
  // Combine base domain with additional domain filters if provided
  // The API expects domain wrapped in an array: [[["user", "=", userId]]]
  let finalDomain: any[];
  if (domain.length > 0) {
    // Combine base domain with additional domain using AND
    finalDomain = [["AND", baseDomain, domain]];
  } else {
    // Just wrap the base domain in array as per API format: [[["user", "=", userId]]]
    finalDomain = [baseDomain];
  }

  // Default fields if not provided
  const fieldsToFetch = fields || [
    "tenant.name",
    "tenant.institution_type",
    "tenant.institution_code",
    "tenant.registration_number",
    "tenant.users",
    "tenant.email",
    "tenant.phone",
    "tenant.alternate_phone",
    "tenant.website",
    "tenant.address",
    "tenant.city",
    "tenant.province",
    "tenant.postal_code",
    "tenant.municipality",
    "tenant.timezone",
    "tenant.logo_url",
    "tenant.logo_filename",
    "tenant.logo_key",
    "tenant.logo_mime_type",
    "tenant.logo_size",
    "tenant.currency",
    "tenant.currency_symbol",
    "tenant.is_active",
    "tenant.created_by",
    "tenant.created_date",
    "tenant.academic_year",
    "tenant.academic_year.session",
    "tenant.academic_year.start_date",
    "tenant.academic_year.end_date",
    "tenant.is_base_branch"
  ];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.user_tenant_rel.search_read",
    id: 1,
    params: [
      finalDomain,
      offset,
      limit,
      null, // sort (null means no sorting)
      fieldsToFetch, // fields array
      {} // context
    ]
  };

  const response = await trytonApiCall(body);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch tenants");

  // Handle response - search_read returns array with nested "tenant." structure
  const rawData = Array.isArray(response) ? response : [];
  
  // Transform the response to flatten the "tenant." structure
  const transformedData = rawData.map((item: any) => {
    const tenantData = item["tenant."] || {};
    const academicYear = Array.isArray(tenantData["academic_year."]) 
      ? tenantData["academic_year."][0] 
      : null;
    
    return {
      // Use the relation id, but tenant id from tenant. object
      id: tenantData.id || item.id,
      relation_id: item.id, // Keep relation id if needed
      // Extract all tenant fields
      name: tenantData.name,
      email: tenantData.email,
      currency: tenantData.currency,
      currency_symbol: tenantData.currency_symbol,
      is_base_branch: tenantData.is_base_branch,
      institution_code: tenantData.institution_code,
      institution_type: tenantData.institution_type,
      registration_number: tenantData.registration_number,
      phone: tenantData.phone,
      alternate_phone: tenantData.alternate_phone,
      website: tenantData.website,
      address: tenantData.address,
      city: tenantData.city,
      province: tenantData.province,
      postal_code: tenantData.postal_code,
      municipality: tenantData.municipality,
      timezone: tenantData.timezone,
      is_active: tenantData.is_active,
      // Handle academic year and session
      current_session_id: academicYear?.id || null,
      academic_year: academicYear ? {
        id: academicYear.id,
        session: academicYear.session,
        start_date: academicYear.start_date,
        end_date: academicYear.end_date
      } : null
    };
  });
  return {
    result: transformedData,
    count: (transformedData.length-1) || 0 // == Dont show home branch count in the UI
  };
}

// === Creates a new branch ( Create Tenant API) ===
export async function createTenant(payload: any) {
  const sanitizedPayload = sanitizeEmptyStrings(payload);
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.create_tenant",
    id: 3,
    params: [
      [sanitizedPayload],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  
  // Handle error response
  if (data?.error) {
    throw new Error(data.error.message || "Failed to create tenant");
  }
  
  // Return the full response object with code, data, and message
  return data;
}

// === Update a branch ( Update tenant API ) ===
export async function updateTenant(id: number, updates: any) {
  const sanitizedUpdates = sanitizeEmptyStrings(updates);
  delete sanitizedUpdates.session_name;
  delete sanitizedUpdates.start_date;
  delete sanitizedUpdates.end_date;
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.write",
    id: 4,
    params: [
      [id],
      sanitizedUpdates,
      {}
    ]
  };
  const data = await trytonApiCall(body);
  
  // Handle null response (successful update)
  if (data === null) {
    return null; // Return null to indicate successful update
  }
  
  // Handle error response
  if (data?.error) {
    throw new Error(data.error.message || "Failed to update tenant");
  }
  
  // Handle successful response with data
  return data;
}

// === Delete a branch ( Deletes tenant API ) ===
export async function deleteTenant(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.tenant.delete",
    id: 5,
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to delete tenant");
  return data && typeof data.result !== "undefined" ? data.result : null;
}

// === Fetch user data for that tenant to show in the branch switcher modal ===
export async function fetchUserById(userId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.res.user.read",
    id: 3,
    params: [
      [userId],
      [
        "id",
        "name",
        "email",
        "login",
        "user_type",
        "role.name",
        "tenant.website",
        "tenant.phone",
        "tenant.name",
        "tenant.address",
        "student.class_",
        "student.section",
        "uploaded_files_count",
        "uploaded_files_total_size",
        "parent",
        "staff"
      ],
      {}
    ]
  };
  const res = await trytonApiCall(body);
  if (res && res.length > 0) {
    return res;
  }
  throw new Error("User not found");
}