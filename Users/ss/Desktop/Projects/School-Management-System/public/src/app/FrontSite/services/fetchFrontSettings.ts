import { trytonApiCall } from "@/lib/utils";

export interface FrontCmsSettings {
  id: number;
  front_cms_enabled: boolean;
  sidebar_enabled: boolean;
  language_rtl_enabled: boolean;
  sidebar_news: boolean;
  sidebar_complain: boolean;
  language: string;
  footer_text: string;
  cookie_consent: boolean;
  google_analytics: string;
  youtube_url: string;
  google_plus_url: string;
  linkedin_url: string;
  instagram_url: string;
  pinterest_url: string;
  whatsapp_url: string;
  twitter_url:string;
  facebook_url:string;
  logo_filename: string;
  logo_url: string;
  favicon_filename: string;
  favicon_url: string;
}

// Cache storage
let cachedCmsSettings: FrontCmsSettings | null = null;
let cmsCacheLoaded = false;

export async function fetchFrontCmsSettings(): Promise<FrontCmsSettings> {
  if (cmsCacheLoaded && cachedCmsSettings) {
    return cachedCmsSettings;
  }

  const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);

  const payload = {
    jsonrpc: "2.0",
    method: "model.front.cms.settings.search_read",
    id: 3,
    params: [
      [["tenant", "=", tenantId]],
      0,
      1,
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
        "twitter_url",
        "whatsapp_url",
        "facebook_url",
        "logo_filename",
        "logo_url",
        "favicon_filename",
        "favicon_url",
      ],
      {},
    ],
  };

  try {
    const result = await trytonApiCall(payload);

    if (!result || result.length === 0) {
      throw new Error("No CMS settings found for this tenant.");
    }

    const raw = result[0];

    const mapped: FrontCmsSettings = {
      id: raw.id,
      front_cms_enabled: raw.front_cms_enabled ?? false,
      sidebar_enabled: raw.sidebar_enabled ?? false,
      language_rtl_enabled: raw.language_rtl_enabled ?? false,
      sidebar_news: raw.sidebar_news ?? false,
      sidebar_complain: raw.sidebar_complain ?? false,
      language: raw.language ?? "en",
      footer_text: raw.footer_text ?? "",
      cookie_consent: raw.cookie_consent ?? false,
      google_analytics: raw.google_analytics ?? "",
      youtube_url: raw.youtube_url ?? "",
      google_plus_url: raw.google_plus_url ?? "",
      linkedin_url: raw.linkedin_url ?? "",
      instagram_url: raw.instagram_url ?? "",
      pinterest_url: raw.pinterest_url ?? "",
      whatsapp_url: raw.whatsapp_url ?? "",
      facebook_url: raw.facebook_url ?? "",
      twitter_url: raw.twitter_url ?? "",
      logo_filename: raw.logo_filename ?? "",
      logo_url: raw.logo_url ?? "",
      favicon_filename: raw.favicon_filename ?? "",
      favicon_url: raw.favicon_url ?? "",
    };

    cachedCmsSettings = mapped;
    cmsCacheLoaded = true;

    return mapped;
  } catch (e) {
    console.error("fetchFrontCmsSettings error:", e);
    throw e;
  }
}

export function clearCmsCache() {
  cachedCmsSettings = null;
  cmsCacheLoaded = false;
}

export async function refreshFrontCmsSettings(): Promise<FrontCmsSettings> {
  clearCmsCache();
  return await fetchFrontCmsSettings();
}

export function isCmsCacheLoaded(): boolean {
  return cmsCacheLoaded;
}