// services/inventory/supplier.ts
import { trytonApiCall } from "@/lib/utils";

export interface SupplierPayload {
  name: string;
  phone: string;
  email: string;
  address: string;
  contact_person_name: string;
  contact_person_phone: string;
  contact_person_email: string;
}

 export interface SupplierData extends SupplierPayload {
  Id: number;
}
export const createSupplierApi = async (payload: SupplierPayload) => {
  try {
    const newId = await trytonApiCall({
      id: 1,
      method: "model.school.inventory.item.supplier.create",
      params: [[payload], {}],
    });

    return newId[0]; // Returns the ID of the created supplier
  } catch (err) {
    console.error("Failed to create supplier:", err);
    throw err;
  }
};
