import { trytonApiCall } from "@/lib/utils";

/**
 * Fetch all item categories
 */
export const fetchItemCategories = async () => {
  const result = await trytonApiCall({
    id: Date.now(),
    method: "model.school.inventory.item.category.search_read",
    params: [[], 0, null, null, ["id", "name", "description", "active"], {}],
  });

  if (Array.isArray(result)) {
    return result.map((item: any) => ({
      id: Number(item.id),
      name: String(item.name || ""),
      description: String(item.description || ""),
    }));
  }

  return [];
};

/**
 * Create a new item category
 */
export const createItemCategory = async (data: {
  name: string;
  description?: string;
}) => {
  return await trytonApiCall({
    id: Date.now(),
    method: "model.school.inventory.item.category.create",
    params: [[{ name: data.name, description: data.description || "" }], {}],
  });
};

/**
 * Update an existing item category
 */
export const updateItemCategory = async (data: {
  id: number;
  name: string;
  description?: string;
}) => {
  return await trytonApiCall({
    id: Date.now(),
    method: "model.school.inventory.item.category.write",
    params: [
      [data.id],
      {
        name: data.name,
        description: data.description || "",
      },
      {},
    ],
  });
};

/**
 * Delete an item category
 */
export const deleteItemCategory = async (id: number) => {
  return await trytonApiCall({
    id: Date.now(),
    method: "model.school.inventory.item.category.delete",
    params: [[id], {}],
  });
};
