import { trytonApiCall } from "@/lib/utils";

export async function fetchGeneralSettings() {
  const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
  const body = {
    jsonrpc: "2.0",
    method: "model.general.settings.search_read",
    id: 1,
    params: [
      [
        ["tenant", "=", tenantId]
      ],
      0,
      null,
      null,
      [
        "school_name",
        "school_code",
        "address",
        "phone",
        "email",
        "start_day_of_week",
        "currency_format",
        "date_format"
      ],
      {}
    ],
  };

  return trytonApiCall(body);
}

export async function updateGeneralSettings(id: number, payload: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.general.settings.update_settings",
    id: 2,
    params: [[id], payload, {}],
  };

  return trytonApiCall(body);
}
