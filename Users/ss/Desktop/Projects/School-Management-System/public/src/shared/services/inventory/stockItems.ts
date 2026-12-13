
import { trytonApiCall } from "@/lib/utils";
// Suppliers API
export const fetchSuppliers = async (): Promise<{ id: number; name: string }[]> => {
  try {
    const result = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.supplier.search_read",
      params: [
        [["active", "=", true]], // Fetch only active suppliers
        0,  // Offset
        null, // Limit
        null, // Order
        [
          "id",                   // Supplier ID
          "name",                 // Supplier name
          "phone",                // Phone number
          "email",                // Email ID
          "address",              // Address
          "contact_person_name",  // Contact person name
          "contact_person_phone", // Contact person phone
          "contact_person_email", // Contact person email
          "active"                // Active status
        ],
        {},
      ],
    });

    // Return formatted supplier objects
    return result.map((s: any) => ({
      id: s.id,
      name: s.name,
    }));
  } catch (error) {
    console.error("Error fetching suppliers:", error);
    return [];
  }
};

export interface StockItemPayload {
  item: number;               // Item ID
  category: number;           // Category ID
  supplier: number;           // Supplier ID
  store: number;              // Store ID
  quantity: number;           // Quantity
  purchase_price: number;     // Purchase price
  description?: string;       // Optional description
  document_upload?: string;   // Base64 encoded file content
  document_filename?: string; // Original file name
}

export const createStockItem = async (payload: StockItemPayload) => {
  try {
    const response = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.stock.create",
      params: [
        [
          {
            item: payload.item,
            category: payload.category,
            supplier: payload.supplier,
            store: payload.store,
            quantity: payload.quantity,
            purchase_price: payload.purchase_price,
            description: payload.description,
            document_upload: payload.document_upload,
            document_filename: payload.document_filename,
          },
        ],
        {},
      ],
    }
);

    return response; 
   // API returns created stock item info
  } catch (error) {
    console.error("Error creating stock item:", error);
    throw error;
  }
};
// for Reading


interface AddItemData {
  Id: number;
  ItemCategory: string | number | [number, string];
  Item: string | [number, string];
  Supplier: string | [number, string];
  Store: string | [number, string];
  Quantity: string | number;
  PurchasePrice: string | number | { value?: string | number };
  Date:
    | string
    | {
        __class__?: string;
        year: number;
        month: number;
        day: number;
      };
  AttachDocuments?: string;
  Description?: string;
  active?: boolean;
  // Display names for table
  ItemName?: string;
  ItemCategoryName?: string;
  SupplierName?: string;
  StoreName?: string;
}


export const fetchStockItems = async (): Promise<AddItemData[]> => {
  try {
    const result = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.stock.search_read",
      params: [
        [["active", "=", true]], // Fetch only active stock entries
        0,    // offset
        null, // no limit
        null, // no order
        [
          "id",
          "item.name",
          "category.name",
          "supplier.name",
          "supplier.id",
          "item.id",
          "category.id",
          "store.id",
          "store.name",
          "quantity",
          "purchase_price",
          "date",
          "description",
          "attachment_url",
          "attachment_filename",
          "active",
        ],
        {},
      ],
    });

    // Helper function to format date
    const formatDate = (date: any): string => {
      if (!date) return "";
      if (typeof date === "string") return date;
      if (date.year && date.month && date.day) {
        // Format as YYYY-MM-DD for date input
        const year = date.year;
        const month = String(date.month).padStart(2, '0');
        const day = String(date.day).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
      return "";
    };

    // Map the API result to your AddItemData type
    return result.map((stock: any) => ({
      Id: stock.id,
      // Return IDs for form fields
      Item: stock["item."]?.id || stock.Item,
      ItemCategory: stock["category."]?.id || stock.ItemCategory,
      Supplier: stock["supplier."]?.id || stock.Supplier,
      Store: stock["store."]?.id || stock.Store,
      Quantity: stock.quantity,
      PurchasePrice: stock["purchase_price"]?.decimal || stock.PurchasePrice,
      Date: formatDate(stock.date),
      Description: stock.description,
      AttachDocuments: stock.attachment_url || "",
      active: stock.active,
      // Store display names for table display
      ItemName: stock["item."]?.name,
      ItemCategoryName: stock["category."]?.name,
      SupplierName: stock["supplier."]?.name,
      StoreName: stock["store."]?.name,
    }));
  } catch (error) {
    console.error("Error fetching stock items:", error);
    return [];
  }
};
// Update ItemStock

export const updateStockItem = async (
  stockId: number,
  updates: Partial<{
    name:string;
    category: number;
    item: number;
    supplier: number;
    store: number;
    quantity: number;
    description: string;
    purchase_price: number | string;
    document_upload?: string;
    document_filename?: string;
  }>
) => {
  try {
    const response = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.stock.write",
      params: [
        [stockId], // ✅ Stock ID array
        updates,   // ✅ Fields to update
        {},        // Context (optional)
      ],
    });

    if (response?.error) {
      throw new Error(response.error.message || "Error updating stock item");
    }

    return response?.result;
  } catch (error: any) {
    console.error("Error updating stock item:", error);
    throw error;
  }
};
// delete ItemStock
export const deleteStockItem = async (stockId: number) => {
  try {
    const response = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.stock.delete",
      params: [
        [stockId], // ✅ Stock ID in array form
        {},        // ✅ Empty context object
      ],
    });

    if (response?.error) {
      throw new Error(response.error.message || "Error deleting stock item");
    }

    return response?.result;
  } catch (error: any) {
    console.error("Error deleting stock item:", error);
    throw error;
  }
};
export interface StockItem {
  id: number;
  "item.": { id: number; name: string };          // Use quotes for invalid identifier
  "category.": { id: number; name: string };
  "supplier.": { id: number; name: string };
  "store.": { id: number; name: string };
  quantity: number;
  purchase_price: { __class__: "Decimal"; decimal: string };
  date: { __class__: "date"; year: number; month: number; day: number } | string;
  description: string;
  attachment_url?: string;
  attachment_filename?: string;
  active: boolean;
}

export async function fetchStockItem(stockId: number): Promise<StockItem | null> {
  const payload = {
    id: 1,
    method: "model.school.inventory.item.stock.search_read",
    params: [
      [
        ["id", "=", stockId],
        ["active", "=", true]
      ],
      0,
      null,
      null,
      [
        "id",
        "item.name",
        "item.id",
        "category.name",
        "category.id",
        "supplier.name",
        "supplier.id",
        "store.name",
        "store.id",
        "quantity",
        "purchase_price",
        "date",
        "description",
        "attachment_url",
        "attachment_filename",
        "active",
      ],
      {}
    ]
  };

  try {
    const response = await trytonApiCall(payload); // your existing API call function

    if (response.length > 0) {
      return response[0] as StockItem;
    }
    return null;
  } catch (error) {
    console.error("Error fetching stock item:", error);
    return null;
  }
}
