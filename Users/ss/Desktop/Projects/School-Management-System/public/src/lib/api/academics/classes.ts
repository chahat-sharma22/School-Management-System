import { trytonApiCall } from "@/lib/utils";

const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


// Create Class API
// export async function createClass({ name, code, description, tenantId }: { name: string; code: string; description: string; tenantId: number }) {
//   const body = {
//     jsonrpc: "2.0",
//     id: 101,
//     method: "model.school.class.create",
//     params: [
//       [
//         { name, code, description, tenant: tenantId }
//       ],
//       {}
//     ]
//   };

//   const data = await trytonApiCall(body);

//   console.log("Tryton createClass response:", data);

//   if (data?.error) throw new Error(data.error.message || "Failed to create class");

//   const classId = data?.result?.[0];
//   if (!classId) throw new Error("No class ID returned");

//   return classId;
// }
export async function createClass({
  name,
  code,
  description,
  sectionIds = [],
}: {
  name: string;
  code: string;
  description: string;
  sectionIds?: number[];
}) {
  const body = {
    jsonrpc: "2.0",
    id: 101,
    method: "model.school.class.create",
    params: [
      [
        {
          name,
          code,
          description,
          ...(sectionIds.length > 0 && {
            sections: [["add", sectionIds]],
          }),
        },
      ],
      {},
    ],
  };

  return trytonApiCall(body);
}

// Utility to get tenantId for current user
// export async function getTenantIdForCurrentUser() {
//   // let userEmail = localStorage.getItem("userEmail");
//   // if (!userEmail) {
//   //   const userId = localStorage.getItem("userId");
//   //   if (userId && userId !== "null") {
//   //     try {
//   //       const body = {
//   //         jsonrpc: "2.0",
//   //         method: "model.res.user.read",
//   //         id: 3,
//   //         params: [
//   //           [parseInt(userId, 10)],
//   //           ["id", "name", "email", "login", "user_type", "role"],
//   //           {}
//   //         ]
//   //       };
//   //       const userResponse = await import("@/lib/utils").then(m => m.trytonApiCall(body));
//   //       const user = userResponse && userResponse.length > 0 ? userResponse[0] : null;
//   //       if (user) {
//   //         userEmail = user.email || user.login || "";
//   //         if (userEmail) {
//   //           localStorage.setItem("userEmail", userEmail);
//   //         }
//   //       }
//   //     } catch (error) {
//   //       // ignore
//   //     }
//   //   }
//   // }
//   // if (!userEmail) throw new Error("User email not found. Please login again.");
//   // // Fetch businesses inline to avoid import cycles
//   // const fetchBusinesses = (await import("@/lib/api/super-admin/business")).fetchBusinesses;
//   // const businessesRes = await fetchBusinesses();
//   // const businesses = Array.isArray(businessesRes?.result) ? businessesRes.result : businessesRes;
//   // const business = businesses.find((b: any) => b.email === userEmail);
//   // if (!business) throw new Error("Could not find your school in the system.");
//   return 1;
// }

// Fetch Classes API
export async function fetchClasses() {
  const body = {
    jsonrpc: "2.0",
    // id: 403,
    method: "model.school.class.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], // Order by ID descending (newest first)
      [
        "id",
        "name",
        "code",
        "description",
        "sections",
        "sections.name"
      ],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

// Fetch classes with pagination support
export async function fetchClassesPaginated(
  page = 1,
  pageSize = 10,
  search?: string
) {
  const offset = (page - 1) * pageSize;

  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  const body = {
    jsonrpc: "2.0",
    id: 404,
    method: "model.school.class.search_read",
    params: [
      domain, // Domain filter with search
      offset, // Offset
      pageSize, // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "code", "description", "sections"],
      {},
    ],
  };

  const searchCountBody = {
    jsonrpc: "2.0",
    method: "model.school.class.search_count",
    id: 405,
    params: [
      domain, // Use the same domain for count
      {},
    ],
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody),
    ]);

    const classes = data || [];
    const total = countData || 0;

    return {
      data: classes,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  } catch (error) {
    console.error("Error fetching classes with pagination:", error);
    throw error;
  }
}
export async function updateClass({
  id,
  name,
  code,
  description,
  sectionIds,
  originalSectionIds,
}: {
  id: number;
  name: string;
  code: string;
  description: string;
  sectionIds: number[];
  originalSectionIds: number[];
}) {
  // Calculate sections to add and remove
  const sectionsToAdd = sectionIds.filter(
    (id) => !originalSectionIds.includes(id)
  );
  const sectionsToRemove = originalSectionIds.filter(
    (id) => !sectionIds.includes(id)
  );

  const body = {
    jsonrpc: "2.0",
    id: 203,
    method: "model.school.class.write",
    params: [
      [id],
      {
        name,
        // code,
        // description,
        sections: [
          ...(sectionsToAdd.length > 0 ? [["add", sectionsToAdd]] : []),
          ...(sectionsToRemove.length > 0
            ? [["remove", sectionsToRemove]]
            : []),
        ],
      },
      {},
    ],
  };

  console.log("[updateClass] Request body:", body);
  console.log("[updateClass] Sections to add:", sectionsToAdd);
  console.log("[updateClass] Sections to remove:", sectionsToRemove);

  const data = await trytonApiCall(body);
  if (data?.error)
    throw new Error(data.error.message || "Failed to update class");
  return data;
}

export async function deleteClass(id: number) {
  const body = {
    jsonrpc: "2.0",
    id: 103,
    method: "model.school.class.delete",
    params: [[id], {}],
  };

  console.log("[deleteClass] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[deleteClass] Response:", data);

  if (data?.error) {
    throw new Error(data?.error?.message || "Failed to delete class");
  }

  // Safely return null if data or data.result is missing
  return data && typeof data.result !== "undefined" ? data.result : null;
}

// creating the class-section FETCH API

/**
 * Fetches class-section data, returning classes and their corresponding sections.
 * @param ids Array of class-section record IDs to fetch. If not provided, fetches all.
 */
export async function fetchClassSections(ids: number[] = []) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class-section.search_read",
    id: 1,
    params: [
      ids.length ? [["id", "in", ids]] : [],
      {
        fields: ["id", "class_", "class_.name", "section", "section.name"],
      },
    ],
  };

  console.log("[fetchClassSections]!!!!!!!! Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[fetchClassSections] Response:", data);

  if (data.error)
    throw new Error(data.error.message || "Failed to fetch class-section data");
  // Optionally, map the result to a more convenient structure
  return data;
}

export async function fetchSections(ids: number[] = []) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.read",
    id: 1,
    params: [ids, ["id", "sections.name"], {}],
  };

  const data = await trytonApiCall(body);

  if (data.error)
    throw new Error(data.error.message || "Failed to fetch class-section data");
  return data;
}

export async function fetchSectionsForMultiClass(ids: number[] = []) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.search_read",
    id: 1,
    params: [[],0,null,null, ["id", "sections.name"], {}],
  };

  const data = await trytonApiCall(body);

  if (data.error)
    throw new Error(data.error.message || "Failed to fetch class-section data");
  return data;
}

// Create class-section relationships
export async function createClassSections(
  classId: number,
  sectionIds: number[]
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class-section.create",
    id: 1,
    params: [
      sectionIds.map((sectionId) => ({
        class_: classId,
        section: sectionId,
        // tenant: tenantId
      })),
      {},
    ],
  };

  const data = await trytonApiCall(body);

  if (data?.error) {
    throw new Error(
      data.error.message || "Failed to create class-section relationships"
    );
  }

  return data?.result;
}

// Fetch all class-section records for a given classId
export async function fetchSectionsForClass() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class-section.search_read",
    id: 1,
    params: [[], ["id"], {}],
  };
  return trytonApiCall(body);
}

// Search for class-section IDs for a given class
export async function fetchSectionIdsForClass(classId: number) {
  console.log("this is fetchSectionIds For ClASS")
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class-section.search",
    id: 1,
    params: [
      [["class_", "=", classId]], // domain
      0, // offset
      100, // limit
      {}, // ✅ context (required!)
    ],
  };
  console.log("[fetchSectionIdsForClass]!!!! Request body:", body);
  return trytonApiCall(body);
}

// Read class-section records by IDs
export async function readClassSectionsByIds(ids: number[]) {
  console.log("this is readClassSectionsByIds")
  if (!ids || ids.length === 0) {
    console.warn(
      "readClassSectionsByIds called with empty or missing ids:",
      ids
    );
    return [];
  }
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class-section.read",
    id: 1,
    params: [
      ids,
      ["id", "class_", "class_.name", "section", "section.name"],
      {},
    ],
  };
  return trytonApiCall(body);
}
