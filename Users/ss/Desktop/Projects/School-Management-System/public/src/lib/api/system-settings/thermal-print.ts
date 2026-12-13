import { trytonApiCall } from "@/lib/utils";

export async function fetchThermalPrintSettings() {
  const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
  const body = {
    method: "model.thermal.print.settings.search_read",
    params: [
      [["tenant", "=", tenantId]],
      0,
      null,
      null,
      ["thermal_print_enabled", "school_name", "address", "footer_text"],
      {},
    ],
    jsonrpc: "2.0",
  };

  return trytonApiCall(body);
}

export async function updateThermalPrintSettings(recordId: number, diff: any) {
  const body = {
    id: 402,
    method: "model.thermal.print.settings.write",
    params: [[recordId], diff, {}],
  };

  return trytonApiCall(body);
}
