import { trytonApiCall } from "@/lib/utils";

export interface CreatePagesData {
  title: string;
  description: string;
  featured_image?: number;
  page_media?: number[];
  page_type: string;
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  sidebar?: boolean;
}

export interface PagesData {
  id: number;
  title: string;
  description: string;
  tenant?: number;
  url: string;
  sidebar?: boolean;
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  page_type: string;
  featured_image?: {
    id?: number;
    file_upload_url: string;
  };
  page_media?: {
    id: number;
    file_upload_url: string;
  }[];
}

let cachedPages: PagesData[] = [];
let pagesLoaded: boolean = false;

export async function createPages(pagesData: CreatePagesData): Promise<void> {
  const createData: any = {
    title: pagesData.title,
    description: pagesData.description,
    tenant: Number(localStorage.getItem('tenantIDs')),
    sidebar: pagesData.sidebar ?? false,
    page_type: pagesData.page_type,
  };

  if (pagesData.featured_image !== undefined) createData.featured_image = pagesData.featured_image;

  if (pagesData.meta_title !== undefined) createData.meta_title = pagesData.meta_title;
  if (pagesData.meta_keyword !== undefined) createData.meta_keyword = pagesData.meta_keyword;
  if (pagesData.meta_description !== undefined) createData.meta_description = pagesData.meta_description;

  if (pagesData.page_media && pagesData.page_media.length > 0) {
    createData.page_media = [["add", pagesData.page_media]];
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.pages.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
  pagesLoaded = false;
}

export async function updatePages(id: number, pagesData: Partial<CreatePagesData>): Promise<void> {
  const changes: any = {};

  if ('title' in pagesData) changes.title = pagesData.title;
  if ('description' in pagesData) changes.description = pagesData.description;
  if ('url' in pagesData) changes.url = pagesData.url;
  if ('sidebar' in pagesData) changes.sidebar = pagesData.sidebar ?? false;
  if ('page_type' in pagesData) changes.page_type = pagesData.page_type;
  if ('featured_image' in pagesData) changes.featured_image = pagesData.featured_image;
  if ('meta_title' in pagesData) changes.meta_title = pagesData.meta_title;
  if ('meta_keyword' in pagesData) changes.meta_keyword = pagesData.meta_keyword;
  if ('meta_description' in pagesData) changes.meta_description = pagesData.meta_description;

  let needFetch = false;
  if ('page_media' in pagesData) {
    needFetch = true;
  }

  let current: PagesData | null = null;
  if (needFetch) {
    current = await fetchPagesById(id);
    if (!current) {
      throw new Error('Page not found');
    }
  }

  if ('page_media' in pagesData) {
    const currentPageMediaIds = current!.page_media?.map(m => m.id) || [];
    const newPageMediaIds = pagesData.page_media || [];
    const removes = currentPageMediaIds.filter((id: number): boolean => !newPageMediaIds.includes(id));
    const adds = newPageMediaIds.filter((id: number): boolean => !currentPageMediaIds.includes(id));
    changes.page_media = [];
    if (removes.length > 0) {
      changes.page_media.push(["remove", removes]);
    }
    if (adds.length > 0) {
      changes.page_media.push(["add", adds]);
    }
    if (changes.page_media.length === 0) {
      delete changes.page_media;
    }
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.pages.write",
    params: [
      [id],
      changes,
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after update
  pagesLoaded = false;
}

export async function deletePages(id: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.pages.delete",
    params: [
      [id],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after deletion
  pagesLoaded = false;
}

export async function fetchPagesById(id: number): Promise<PagesData | null> {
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
    "page_type",
    "page_media.id",
    "page_media.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.pages.search_read",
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

  const rawPage = response[0];

  // Transform raw response to match PagesData interface
  const mappedPage: PagesData = {
    id: rawPage.id,
    title: rawPage.title || "",
    description: rawPage.description || "",
    tenant: rawPage.tenant,
    url: rawPage.url || "",
    sidebar: rawPage.sidebar || false,
    meta_title: rawPage.meta_title,
    meta_keyword: rawPage.meta_keyword,
    meta_description: rawPage.meta_description,
    page_type: rawPage.page_type || "",
    featured_image: rawPage['featured_image.'],
    page_media: rawPage['page_media.'] || [],
  };

  return mappedPage;
}

export async function fetchPages(): Promise<PagesData[]> {
  // Return cached data if available
  if (pagesLoaded) {
    return cachedPages;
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
    "page_type",
    "page_media.id",
    "page_media.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.pages.search_read",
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
  const rawPages = response || [];

  // Transform raw response to match PagesData interface
  const mappedPages: PagesData[] = rawPages.map((page: any) => ({
    id: page.id,
    title: page.title || "",
    description: page.description || "",
    tenant: page.tenant,
    url: page.url || "",
    sidebar: page.sidebar || false,
    meta_title: page.meta_title,
    meta_keyword: page.meta_keyword,
    meta_description: page.meta_description,
    page_type: page.page_type || "",
    featured_image: page['featured_image.'],
    page_media: page['page_media.'] || [],
  }));

  cachedPages = mappedPages;
  pagesLoaded = true;
  return cachedPages;
}

export function clearPagesCache(): void {
  cachedPages = [];
  pagesLoaded = false;
}