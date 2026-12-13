import { trytonApiCall } from "@/lib/utils";

export interface MediaItem {
  id: number;
  file_name: string;
  file_upload_url: string | null;
  video_upload_url: string | null;
  thumbnail_file_name: string | null;
  thumbnail_image_url: string | null;
}

export const fetchBanners = async (): Promise<MediaItem[]> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.search_read",
    params: [
      [["is_banner", "=", true],["tenant", "=",Number(localStorage.getItem("tenantIDs"))]],
      0,
      null,
      null,
      [
        "id",
        "file_name",
        "file_upload_url",
        "video_upload_url",
        "thumbnail_file_name",
        "thumbnail_image_url"
      ],
      {}
    ]
  };

  const result = await trytonApiCall(payload);
  return Array.isArray(result) ? result : [];
};

export const updateBanner = async (id: number, isBanner: boolean): Promise<void> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.write",
    params: [
      [id],
      {
        is_banner: isBanner
      },
      {}
    ]
  };

  await trytonApiCall(payload);
};