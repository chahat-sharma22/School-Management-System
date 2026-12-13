// lib/api/fetchTenantContact.ts

import { trytonApiCall } from "@/lib/utils";

/**
 * Fetches tenant email and phone for a given user ID
 * @param userId - The ID of the user
 * @returns Promise with tenant contact info or throws error
 */
export async function fetchTenantContact(userId: number): Promise<{
  email: string | null;
  phone: string | null;
  address: string | null;
  name: string | null;
}> {
  const body = {
    jsonrpc: "2.0",
    method: "model.res.user.get_user_with_permissions",
    id: 4,
    params: [
      [userId],
      ["tenant.email", "tenant.phone","tenant.address","tenant.name"],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);

    if (response && response.length > 0) {
      const userData = response[0];
      const tenantEmail = userData["tenant."].email || null;
      const tenantPhone = userData["tenant."].phone || null;
      const tenantAddress = userData["tenant."].address || null;
      const tenantName = userData["tenant."].name || null;

      // Store in localStorage
      localStorage.setItem("tenantEmail", tenantEmail || "");
      localStorage.setItem("tenantPhone", tenantPhone || "");
      localStorage.setItem("tenantAddress", tenantAddress || "");
      localStorage.setItem("tenantName", tenantName || "");

      return { email: tenantEmail, phone: tenantPhone, address: tenantAddress,name: tenantName };
    } else {
      throw new Error("No user data returned");
    }
  } catch (error) {
    console.error("Failed to fetch tenant contact:", error);
    throw error;
  }
}