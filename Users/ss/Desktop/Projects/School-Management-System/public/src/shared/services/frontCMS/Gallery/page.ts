// galleryApi.ts
import { trytonApiCall } from "@/lib/utils";

export interface CreateGalleryData {
  title: string;
  description: string;
  featured_image?: number;
  media?: number[];
  gallery_images?: number[];
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  sidebar?: boolean;
}

export interface GalleryData {
  id: number;
  title: string;
  description: string;
  tenant?: number;
  url: string;
  sidebar?: boolean;
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  featured_image?: {
    id?: number;
    file_upload_url: string;
  };
  media?: {
    id: number;
    file_upload_url: string;
  }[];
  gallery_images?: {
    id: number;
    file_upload_url: string;
  }[];
}

let cachedGalleries: GalleryData[] = [];
let galleriesLoaded: boolean = false;

export async function createGallery(galleryData: CreateGalleryData): Promise<void> {
  const createData: any = {
    title: galleryData.title,
    description: galleryData.description,
    tenant: Number(localStorage.getItem('tenantIDs')),
    sidebar: galleryData.sidebar ?? false,
  };

  if (galleryData.featured_image !== undefined) createData.featured_image = galleryData.featured_image;

  if (galleryData.meta_title !== undefined) createData.meta_title = galleryData.meta_title;
  if (galleryData.meta_keyword !== undefined) createData.meta_keyword = galleryData.meta_keyword;
  if (galleryData.meta_description !== undefined) createData.meta_description = galleryData.meta_description;

  if (galleryData.media && galleryData.media.length > 0) {
    createData.media = [["add", galleryData.media]];
  }

  if (galleryData.gallery_images && galleryData.gallery_images.length > 0) {
    createData.gallery_images = [["add", galleryData.gallery_images]];
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.gallery.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after creation
  galleriesLoaded = false;
}

export async function updateGallery(id: number, galleryData: Partial<CreateGalleryData>): Promise<void> {
  const changes: any = {};

  if ('title' in galleryData) changes.title = galleryData.title;
  if ('description' in galleryData) changes.description = galleryData.description;
  if ('url' in galleryData) changes.url = galleryData.url;
  if ('sidebar' in galleryData) changes.sidebar = galleryData.sidebar ?? false;
  if ('featured_image' in galleryData) changes.featured_image = galleryData.featured_image;
  if ('meta_title' in galleryData) changes.meta_title = galleryData.meta_title;
  if ('meta_keyword' in galleryData) changes.meta_keyword = galleryData.meta_keyword;
  if ('meta_description' in galleryData) changes.meta_description = galleryData.meta_description;

  let needFetch = false;
  if ('media' in galleryData || 'gallery_images' in galleryData) {
    needFetch = true;
  }

  let current: GalleryData | null = null;
  if (needFetch) {
    current = await fetchGalleryById(id);
    if (!current) {
      throw new Error('Gallery not found');
    }
  }

  if ('media' in galleryData) {
    const currentMediaIds = current!.media?.map(m => m.id) || [];
    const newMediaIds = galleryData.media || [];
    const removes = currentMediaIds.filter((id: number): boolean => !newMediaIds.includes(id));
    const adds = newMediaIds.filter((id: number): boolean => !currentMediaIds.includes(id));
    changes.media = [];
    if (removes.length > 0) {
      changes.media.push(["remove", removes]);
    }
    if (adds.length > 0) {
      changes.media.push(["add", adds]);
    }
    if (changes.media.length === 0) {
      delete changes.media;
    }
  }

  if ('gallery_images' in galleryData) {
    const currentGalleryIds = current!.gallery_images?.map(g => g.id) || [];
    const newGalleryIds = galleryData.gallery_images || [];
    const removes = currentGalleryIds.filter((id: number): boolean => !newGalleryIds.includes(id));
    const adds = newGalleryIds.filter((id: number): boolean => !currentGalleryIds.includes(id));
    changes.gallery_images = [];
    if (removes.length > 0) {
      changes.gallery_images.push(["remove", removes]);
    }
    if (adds.length > 0) {
      changes.gallery_images.push(["add", adds]);
    }
    if (changes.gallery_images.length === 0) {
      delete changes.gallery_images;
    }
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.gallery.write",
    params: [
      [id],
      changes,
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after update
  galleriesLoaded = false;
}

export async function deleteGallery(id: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.gallery.delete",
    params: [
      [id],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after deletion
  galleriesLoaded = false;
}

export async function fetchGalleryById(id: number): Promise<GalleryData | null> {
  const fields = [
    "id",
    "title",
    "description",
    "tenant",
    "url",
    "sidebar",
    "meta_title",
    "featured_image.id",
    "featured_image.file_upload_url",
    "meta_keyword",
    "meta_description",
    "media.id",
    "media.file_upload_url",
    "gallery_images.id",
    "gallery_images.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.gallery.search_read",
    params: [
      [["id", "=", id]],
      0,
      null,
      null,
      fields,
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  if (!response || response.length === 0) return null;

  const rawGallery = response[0];

  // Transform raw response to match GalleryData interface
  const mappedGallery: GalleryData = {
    id: rawGallery.id,
    title: rawGallery.title || "",
    description: rawGallery.description || "",
    tenant: rawGallery.tenant,
    url: rawGallery.url || "",
    sidebar: rawGallery.sidebar || false,
    meta_title: rawGallery.meta_title,
    meta_keyword: rawGallery.meta_keyword,
    meta_description: rawGallery.meta_description,
    featured_image: rawGallery['featured_image.'],
    media: rawGallery['media.'] || [],
    gallery_images: rawGallery['gallery_images.'] || [],
  };

  return mappedGallery;
}

export async function fetchGalleries(): Promise<GalleryData[]> {
  // Return cached data if available
  if (galleriesLoaded) {
    return cachedGalleries;
  }

  const fields = [
    "id",
    "title",
    "description",
    "tenant",
    "url",
    "sidebar",
    "meta_title",
    "featured_image.id",
    "featured_image.file_upload_url",
    "meta_keyword",
    "meta_description",
    "media.id",
    "media.file_upload_url",
    "gallery_images.id",
    "gallery_images.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.gallery.search_read",
    params: [
      [],
      0,
      null,
      null,
      fields,
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  const rawGalleries = response || [];

  // Transform raw response to match GalleryData interface
  const mappedGalleries: GalleryData[] = rawGalleries.map((gallery: any) => ({
    id: gallery.id,
    title: gallery.title || "",
    description: gallery.description || "",
    tenant: gallery.tenant,
    url: gallery.url || "",
    sidebar: gallery.sidebar || false,
    meta_title: gallery.meta_title,
    meta_keyword: gallery.meta_keyword,
    meta_description: gallery.meta_description,
    featured_image: gallery['featured_image.'],
    media: gallery['media.'] || [],
    gallery_images: gallery['gallery_images.'] || [],
  }));

  cachedGalleries = mappedGalleries;
  galleriesLoaded = true;
  return cachedGalleries;
}

export function clearGalleriesCache(): void {
  cachedGalleries = [];
  galleriesLoaded = false;
}