import { trytonApiCall } from "@/lib/utils";

export interface MediaItem {
  id: number;
  file_name: string | null;
  file_upload_url: string | null;
  video_upload_url: string | null;
  thumbnail_file_name: string | null;
  thumbnail_image_url: string | null;
  upload_video_link_url: string | null;  // Added to match updated API response
}

export const fetchMediaItems = async (): Promise<MediaItem[]> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.search_read",
    params: [
      [],
      0,
      null,
      null,
      [
        "id",
        "file_name",
        "file_upload_url",
        "video_upload_url",
        "thumbnail_file_name",
        "thumbnail_image_url",
        "upload_video_link_url"
      ],
      {}
    ]
  };

  const result = await trytonApiCall(payload);
  const items = Array.isArray(result) ? result : [];
  
  // Sanitize display name to prevent downstream errors (uses thumbnail_file_name as fallback for YouTube items)
  return items.map(item => ({
    ...item,
    file_name: item.file_name || item.thumbnail_file_name || 'unnamed',
  })) as MediaItem[];
};

export const uploadMedia = async (file: File): Promise<void> => {
  const storedTenant = localStorage.getItem("tenantIDs");
  const tenant = storedTenant ? Number(storedTenant) : null;

  if (!tenant || isNaN(tenant)) {
    throw new Error("Tenant ID not found in localStorage (key: tenantIDs)");
  }

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const base64Data = await fileToBase64(file);

  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.create",
    params: [
      [
        {
          file_name: file.name,
          file_upload: base64Data,
          tenant: tenant
        }
      ],
      {}
    ]
  };

  await trytonApiCall(payload);
};

export const uploadYouTubeMedia = async (url: string, thumbnailName: string, thumbnailImage: File): Promise<void> => {
  const storedTenant = localStorage.getItem("tenantIDs");
  const tenant = storedTenant ? Number(storedTenant) : null;

  if (!tenant || isNaN(tenant)) {
    throw new Error("Tenant ID not found in localStorage (key: tenantIDs)");
  }

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const base64Data = await fileToBase64(thumbnailImage);

  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.create",
    params: [
      [
        {
          file_name: thumbnailName || 'youtube_video',  // Fallback for consistency; backend may override
          upload_video_link_url: url,
          thumbnail_file_name: thumbnailName,
          thumbnail_image: base64Data,
          tenant: tenant
        }
      ],
      {}
    ]
  };

  await trytonApiCall(payload);
};

export const deleteMedia = async (id: number): Promise<void> => {
  const payload = {
    jsonrpc: "2.0",
    method: "model.media.manager.delete",
    params: [
      [id],
      {}
    ]
  };

  await trytonApiCall(payload);
};