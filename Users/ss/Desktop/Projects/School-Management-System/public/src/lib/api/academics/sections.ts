import { trytonApiCall } from "@/lib/utils";

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Read a specific section by ID (tenant-aware)
export async function readSection(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 203,
    method: "model.school.section.read",
    params: [[id], ["id", "name"], {}],
  };

  console.log("[readSection] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[readSection] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data.error) {
    throw new Error(data?.error?.message || "Failed to read section");
  }
  // Optionally, check tenantId match here if needed
  return data.result;
}

// Fetch all sections for a tenant
export async function fetchSections(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: "2.0",
    id: 204,
    method: "model.school.section.search_read",
    params: [[], offset, pageSize, [["id", "desc"]], ["id", "name"], {}],
  };
  return trytonApiCall(body);
}

// Keep the original function for backward compatibility
export async function fetchSectionsOriginal() {
  const body = {
    jsonrpc: "2.0",
    id: 204,
    method: "model.school.section.search_read",
    params: [[], 0, null, [["id", "desc"]], ["id", "name"], {}],
  };
  return trytonApiCall(body);
}

// Fetch sections with pagination support
export async function fetchSectionsPaginated(
  page = 1,
  pageSize = 10,
  search?: string
) {
  const offset = (page - 1) * pageSize;

  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];

  const body = {
    jsonrpc: "2.0",
    id: 205,
    method: "model.school.section.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.section.search_count",
    id: 206,
    params: [
      domain, // Domain filter with search
      {},
    ],
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody),
    ]);

    const sections = data || [];
    const total = countData || 0;

    return {
      data: sections,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching sections with pagination:", error);
    throw error;
  }
}

// Delete a section by ID (tenant-aware)
export async function deleteSection(id: number) {
  // Optionally, you can fetch and check tenantId before deleting
  const body = {
    jsonrpc: "2.0",
    id: 207,
    method: "model.school.section.delete",
    params: [[id], {}],
  };

  console.log("[deleteSection] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteSection] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data.error)
    throw new Error(data.error.message || "Failed to delete section");
  return typeof data.result !== "undefined" ? data.result : null;
}

// Fetch all section IDs for a tenant
export async function fetchSectionIds() {
  const body = {
    jsonrpc: "2.0",
    id: 202,
    method: "model.school.section.search",
    params: [
      [], // Domain
      0, // Offset
      100, // Limit
    ],
  };

  console.log("[fetchSectionIds] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[fetchSectionIds] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data.error) {
    throw new Error(data?.error?.message || "Failed to fetch section IDs");
  }
  return data.result;
}

// Add a new section for a tenant
export async function addSection(name: string) {
  const body = {
    jsonrpc: "2.0",
    id: 208,
    method: "model.school.section.create",
    params: [
      [
        {
          name,
        },
      ],
      {},
    ],
  };

  console.log("[addSection] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[addSection] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data.error) {
    throw new Error(data?.error?.message || "Failed to add section");
  }
  return data.result;
}

// Update a section by ID (tenant-aware)
export async function updateSection(id: number, name: string) {
  const body = {
    jsonrpc: "2.0",
    id: 209,
    method: "model.school.section.write",
    params: [[id], { name }, {}],
  };

  console.log("[updateSection] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[updateSection] Response:", data);

  if (!data) {
    // Treat null as success (no error)
    return null;
  }
  if (data && data.error) {
    throw new Error(data?.error?.message || "Failed to update section");
  }
  return data.result;
}
