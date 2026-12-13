import { trytonApiCall } from "@/lib/utils";

 export interface ItemStore {
  id: number;
  storeName: string;
  storeNumber: string;
  description?: string;
  active: boolean;
  [key: string]: any;
}
export interface UpdateItemStorePayload {
  id: number;                
  name?: string;              
  code?: string;              
  description?: string;       
  active?: boolean;           
}



// Fetch active item stores with optional pagination and search
export const fetchItemStores = async (
  page = 1,
  size = 10,
  searchQuery = ""
): Promise<{ data: ItemStore[]; total: number }> => {
  try {
    // Fetch all active stores first
    const result: any[] = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.store.search_read",
      params: [
        [["active", "=", true]],
        0,
        null,
        null,
        ["id", "name", "code", "description", "active"],
        {},
      ],
    });

    // Filter by search query
    let filtered = result;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = result.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.code.toLowerCase().includes(q) ||
          (item.description?.toLowerCase().includes(q) ?? false)
      );
    }

    // Pagination
    const offset = (page - 1) * size;
    const paginated = filtered.slice(offset, offset + size);

   return {
  data: paginated.map((store) => ({
    id: store.id,
    storeName: store.name,       // map API 'name' -> storeName
    storeNumber: store.code,     // map API 'code' -> storeNumber
    description: store.description,
    active: store.active,
  })),
  total: filtered.length,
};

  } catch (err) {
    console.error("Error fetching item stores:", err);
    return { data: [], total: 0 };
  }
};
export const editItemStore = async (payload: UpdateItemStorePayload) => {
  const { id, ...fieldsToUpdate } = payload;

  try {
    const success = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.store.write",
      params: [
        [id],           // IDs to update
        fieldsToUpdate, // Fields to update
        {},
      ],
    });

    // Return updated object (merge ID and fields to update)
    return { id, ...fieldsToUpdate };
  } catch (err) {
    console.error("Error updating item store:", err);
    throw err;
  }
};

export const deleteItemStore = async (storeId: number): Promise<boolean> => {
  try {
    await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.store.delete",
      params: [[storeId], {}],
    });
    return true; // success
  } catch (error) {
    console.error("Error deleting item store:", error);
    return false; // failure
  }
};
export interface ItemStoreCreateData {
  name: string;
  code: string;
  description?: string;
}

export const createItemStore = async (data: ItemStoreCreateData) => {
  try {
    const result = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.store.create",
      params: [[data], {}],
    });

    // result usually returns the new record ID(s)
    return result[0]; 
  } catch (error) {
    console.error("Error creating item store:", error);
    throw error;
  }
};