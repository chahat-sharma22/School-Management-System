// shared/services/inventory/issueItems.ts
import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";

// ================= User Roles =================
export async function fetchUserRoles() {
  const tenantId = getCurrentTenantId() ?? null;
  
  if (!tenantId) return [];

  try {
    const result = await trytonApiCall({
      id: 1,
      method: "model.school.role.search_read",
      params: [
        [],
        0,
        null,
        null,
        ["id", "name"],
        {},
      ],
    });
    return result.map((r: any) => ({ id: r.id, name: r.name }));
  } catch (err) {
    console.error("Error fetching user roles:", err);
    return [];
  }
}

// Fetch users by role ID
export const fetchUsersByRoleId = async (roleId: number) => {
  try {
    const users = await trytonApiCall({
      id: 1,
      method: "model.school.staff.search_read",
      params: [
        [["role", "=", roleId]],
        0,
        null,
        null,
        ["first_name", "last_name", "staff_id","id"],
        {},
      ],
    });

    return users.map((u: any) => ({
      label: `${u.first_name} ${u.last_name}`.trim(),
      value: String(u.id),
    }));
  } catch (err) {
    console.error(err);
    return [];
  }
};

// Fetch all staff for "Issued By"
export const fetchUsersIssuedBy = async () => {
  try {
    const users = await trytonApiCall({
      id: 1,
      method: "model.school.staff.search_read",
      params: [
        [],
        0,
        null,
        null,
        ["first_name", "last_name", "staff_id","id"],
        {},
      ],
    });

    return users.map((u: any) => ({
      label: `${u.first_name} ${u.last_name || ""}`.trim(),
      value: String(u.id),
    }));
  } catch (err) {
    console.error(err);
    return [];
  }
};

// Item Category
export interface ItemCategory {
  id: number;
  name: string;
  description?: string;
  active: boolean;
}

export const fetchItemCategories = async (): Promise<ItemCategory[]> => {
  try {
    const categories = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.category.search_read",
      params: [
        [],
        0,
        null,
        null,
        ["id", "name", "description", "active"],
        {},
      ],
    });

    return categories.map((c: any) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      active: c.active,
    }));
  } catch (error) {
    console.error("Error fetching item categories:", error);
    return [];
  }
};

// Items
export interface Item {
  id: number;
  name: string;
  category: number;
  unit: string;
  description: string;
  available_quantity: number;
  total_quantity: number;
  active: boolean;
}

export const fetchItems = async (): Promise<Item[]> => {
  try {
    const result = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.search_read",
      params: [
        [["active", "=", true]],
        0,
        20,
        null,
        [
          "id",
          "name",
          "category",
          "unit",
          "description",
          "available_quantity",
          "total_quantity",
          "active",
        ],
        {},
      ],
    });

    return result.map((item: any) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      unit: item.unit,
      description: item.description,
      available_quantity: item.available_quantity,
      total_quantity: item.total_quantity,
      active: item.active,
    }));
  } catch (error) {
    console.error("Error fetching inventory items:", error);
    return [];
  }
};

// Fetch issued items
interface IssueItemAPIData {
  id: number;
  user_type: string;
  issue_to: { first_name: string };
  issued_by: { first_name: string };
  issue_date: { year: number; month: number; day: number } | string;
  return_date: { year: number; month: number; day: number } | string;
  actual_return_date?: string;
  category: string;
  item: string;
  quantity: number;
  status: "issued" | "returned";
  note?: string;
  active: boolean;
}

interface TrytonRPCParams {
  id: number;
  method: string;
  params: any[];
}


// ✅ Function to fetch active issued items
export const fetchIssuedItems = async (): Promise<IssueItemAPIData[]> => {
  const payload: TrytonRPCParams = {
    id: 1,
    method: "model.school.inventory.item.issue.search_read",
    params: [
      [["active", "=", true]], // domain filter
      0,       // offset
      null,    // limit
      null,    // order
      [
        "id",
        "user_type",
        "issue_to.first_name",
        "issued_by.first_name",
        "issue_date",
        "return_date",
        "actual_return_date",
        "category.name",
        "item.name",
        "quantity",
        "status",
        "note",
        "active",
      ],
      {},
    ],
  };

  const result = await trytonApiCall(payload);

  // Map result to IssueItemAPIData type if needed
  return result.map((r: any) => ({
    id: r.id,
    user_type: r.user_type,
    issue_to: { first_name: r["issue_to."].first_name },
    issued_by: { first_name: r["issued_by."].first_name},
    issue_date: r.issue_date,
    return_date: r.return_date,
    actual_return_date: r.actual_return_date,
    category: r["category."].name,
    item: r["item."].name,
    quantity: r.quantity,
    status: r.status,
    note: r.note,
    active: r.active,
  }));
};

// create Issued Item
export const createIssuedItem = async (data: {
  UserType: number;     // Role ID (e.g., staff/student/teacher)
  IssueTo: number;      // Person ID to whom the item is issued
  IssueBy: number;     // Issuer staff ID
  ItemCategory: number; 
  IssueDate?:string;     // Category ID
  Item: number;          // Item ID
  Quantity?: number;     // Quantity (optional, default 1)
  ReturnDate?: string;  // Optional return date (YYYY-MM-DD)
  Note?: string;         // Optional note
}) => {
  try {
    const response = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.issue.create",
      params: [
        [
          {
           user_type: data.UserType,
      issue_to: data.IssueTo,
      issued_by: data.IssueBy,
      category: data.ItemCategory,
      item: data.Item,
      issue_date: data.IssueDate
        ? new Date(data.IssueDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0], // default today
      quantity: data.Quantity,
      return_date: data.ReturnDate
        ? new Date(data.ReturnDate).toISOString().split("T")[0]
        : null,
      note: data.Note || "",
          },
        ],
        {},
      ],
    });

    return response?.result || null;
  } catch (error) {
    console.error("Error creating issued item:", error);
    throw error;
  }
};
// Update Issued Item

interface UpdateIssuedItemPayload {
  note?: string;
  return_date?: string; // Format: "yyyy-mm-dd"
  [key: string]: any;
}

export const updateIssuedItem = async (
  issueId: number,
  data: UpdateIssuedItemPayload
) => {
  try {
    const payload = {
      id: 1,
      method: "model.school.inventory.item.issue.write",
      params: [
        [issueId], // IDs to update
        data,      // Fields to update
        {}         // Context
      ],
    };

    const result = await trytonApiCall(payload);

    if (!result || result.error) {
      throw new Error(result?.error?.message || "Failed to update issued item");
    }

    return result;
  } catch (err) {
    console.error("Error updating issued item:", err);
    throw err;
  }
};
export const returnIssuedItem = async (issueId: number) => {
  const body = {
    id: 3,
    method: "model.school.inventory.item.issue.return_item",
    params: [[issueId], {}],
  };
  const result = await trytonApiCall(body);
  return result;
};

// services/inventory/issueItems.ts

// ✅ Mark an issued item as inactive
export const deleteIssueItem = async (issueId: number) => {
  try {
    const response = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.issue.write",
      params: [
        [issueId], // List of IDs to update
        { active: false }, // Data to update
        {}, // Context (empty if not needed)
      ],
    });

    return response; // Usually returns [true] if success
  } catch (err) {
    console.error("Failed to mark issue item inactive:", err);
    throw err;
  }
};
