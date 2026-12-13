import { trytonApiCall } from "@/lib/utils";

export async function fetchFrontCmsSettings() {
  const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
  const body = {
    jsonrpc: "2.0",
    method: "model.front.cms.settings.search_read",
    params: [
      [["tenant", "=", tenantId]],
      0,
      null,
      null,
      [
        "front_cms_enabled",
        "sidebar_enabled",
        "language_rtl_enabled",
        "sidebar_news",
        "sidebar_complain",
        "language",
        "footer_text",
        "cookie_consent",
        "google_analytics",
        "youtube_url",
        "google_plus_url",
        "linkedin_url",
        "instagram_url",
        "pinterest_url",
        "logo_filename",
        "logo_url",
        "favicon_filename",
        "favicon_url",
      ],
      {},
    ],
  };

  return trytonApiCall(body);
}

export async function createFrontCmsSettings(payload: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.front.cms.settings.create",
    params: [[payload], {}],
  };
  return trytonApiCall(body);
}

export async function updateFrontCmsSettings(id: number, payload: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.front.cms.settings.write",
    params: [[id], payload, {}],
  };
  return trytonApiCall(body);
}
