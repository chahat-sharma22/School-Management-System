import { trytonApiCall } from "@/lib/utils";

// ---------------- Fetch All Items ----------------
export const fetchItems = async () => {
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
        "category.name",
        "unit",
        "description",
        "available_quantity",
        "total_quantity",
        "active",
      ],
      {},
    ],
  });

  return Array.isArray(result)
    ? result.map((item: any) => ({
        id: Number(item.id),
        item: String(item.name),
        item_category: item["category."] ? String(item["category."].name) : "Unknown",
        category_id: item["category."] ? Number(item["category."].id) : 0,
        unit: String(item.unit),
        description: String(item.description || ""),
        available_quantity: Number(item.available_quantity || 0),
        disabled: !item.active,
      }))
    : [];
};

// ---------------- Fetch Categories ----------------
export const fetchItemCategories = async () => {
  const result = await trytonApiCall({
    id: 1,
    method: "model.school.inventory.item.category.search_read",
    params: [[], 0, null, null, ["id", "name", "active"], {}],
  });

  return Array.isArray(result)
    ? result.map((cat: any) => ({
        id: Number(cat.id),
        name: String(cat.name || "Unknown"),
      }))
    : [];
};

// ---------------- Create Item ----------------
export const createItem = async (data: {
  item: string;
  item_category: string;
  unit: string;
  description?: string;
}) => {
  return await trytonApiCall({
    id: 1,
    method: "model.school.inventory.item.create",
    params: [
      [
        {
          name: data.item,
          category: Number(data.item_category),
          unit: data.unit,
          description: data.description || "",
        },
      ],
      {},
    ],
  });
};

// ---------------- Update Item ----------------
export const updateItem = async (data: {
  id: number;
  item: string;
  item_category: string;
  unit: string;
  description?: string;
}) => {
  return await trytonApiCall({
    id: 1,
    method: "model.school.inventory.item.write",
    params: [
      [data.id],
      {
        name: data.item,
        category: data.item_category ? Number(data.item_category) : null,
        unit: data.unit,
        description: data.description || "",
      },
      {},
    ],
  });
};

// ---------------- Delete Item ----------------
export const deleteItem = async (id: number) => {
  return await trytonApiCall({
    id: 1,
    method: "model.school.inventory.item.delete",
    params: [[id], {}],
  });
};
