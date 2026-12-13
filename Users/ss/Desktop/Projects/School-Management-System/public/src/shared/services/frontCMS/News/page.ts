// newsApi.ts
import { trytonApiCall } from "@/lib/utils";

export interface CreateNewsData {
  title: string;
  description: string;
  date: string;
  feature_image?: number;
  news_media?: number[];
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  sidebar?: boolean;
}

export interface NewsData {
  id: number;
  title: string;
  description: string;
  tenant?: number;
  date: string;
  url: string;
  sidebar?: boolean;
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  feature_image?: {
    id?: number;
    file_upload_url: string;
  };
  news_media?: {
    id: number;
    file_upload_url: string;
  }[];
}

let cachedNews: NewsData[] = [];
let newsLoaded: boolean = false;

function formatDate(rawDate: any): string {
  if (!rawDate) return "";
  if (typeof rawDate === 'string') return rawDate;
  if (rawDate.__class__ === 'date') {
    const year = rawDate.year || '';
    const month = String(rawDate.month || '').padStart(2, '0');
    const day = String(rawDate.day || '').padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return String(rawDate);
}

export async function createNews(newsData: CreateNewsData): Promise<void> {
  const createData: any = {
    title: newsData.title,
    description: newsData.description,
    date: newsData.date,
    tenant: Number(localStorage.getItem('tenantIDs')),
    sidebar: newsData.sidebar ?? false,
  };

  if (newsData.feature_image !== undefined) createData.feature_image = newsData.feature_image;

  if (newsData.meta_title !== undefined) createData.meta_title = newsData.meta_title;
  if (newsData.meta_keyword !== undefined) createData.meta_keyword = newsData.meta_keyword;
  if (newsData.meta_description !== undefined) createData.meta_description = newsData.meta_description;

  if (newsData.news_media && newsData.news_media.length > 0) {
    createData.news_media = [["add", newsData.news_media]];
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.news.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after creation
  newsLoaded = false;
}

export async function updateNews(id: number, newsData: Partial<CreateNewsData>): Promise<void> {
  const changes: any = {};

  if ('title' in newsData) changes.title = newsData.title;
  if ('description' in newsData) changes.description = newsData.description;
  if ('date' in newsData) changes.date = newsData.date;
  if ('url' in newsData) changes.url = newsData.url;
  if ('sidebar' in newsData) changes.sidebar = newsData.sidebar ?? false;
  if ('feature_image' in newsData) changes.feature_image = newsData.feature_image;
  if ('meta_title' in newsData) changes.meta_title = newsData.meta_title;
  if ('meta_keyword' in newsData) changes.meta_keyword = newsData.meta_keyword;
  if ('meta_description' in newsData) changes.meta_description = newsData.meta_description;

  let needFetch = false;
  if ('news_media' in newsData) {
    needFetch = true;
  }

  let current: NewsData | null = null;
  if (needFetch) {
    current = await fetchNewsById(id);
    if (!current) {
      throw new Error('News not found');
    }
  }

  if ('news_media' in newsData) {
    const currentNewsMediaIds = current!.news_media?.map(m => m.id) || [];
    const newNewsMediaIds = newsData.news_media || [];
    const removes = currentNewsMediaIds.filter((id: number): boolean => !newNewsMediaIds.includes(id));
    const adds = newNewsMediaIds.filter((id: number): boolean => !currentNewsMediaIds.includes(id));
    changes.news_media = [];
    if (removes.length > 0) {
      changes.news_media.push(["remove", removes]);
    }
    if (adds.length > 0) {
      changes.news_media.push(["add", adds]);
    }
    if (changes.news_media.length === 0) {
      delete changes.news_media;
    }
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.news.write",
    params: [
      [id],
      changes,
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after update
  newsLoaded = false;
}

export async function deleteNews(id: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.news.delete",
    params: [
      [id],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after deletion
  newsLoaded = false;
}

export async function fetchNewsById(id: number): Promise<NewsData | null> {
  const fields = [
    "id",
    "title",
    "description",
    "tenant",
    "date",
    "url",
    "sidebar",
    "meta_title",
    "feature_image.id",
    "feature_image.file_upload_url",
    "meta_keyword",
    "meta_description",
    "news_media.id",
    "news_media.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.news.search_read",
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

  const rawNews = response[0];

  // Transform raw response to match NewsData interface
  const mappedNews: NewsData = {
    id: rawNews.id,
    title: rawNews.title || "",
    description: rawNews.description || "",
    tenant: rawNews.tenant,
    date: formatDate(rawNews.date),
    url: rawNews.url || "",
    sidebar: rawNews.sidebar || false,
    meta_title: rawNews.meta_title,
    meta_keyword: rawNews.meta_keyword,
    meta_description: rawNews.meta_description,
    feature_image: rawNews['feature_image.'],
    news_media: rawNews['news_media.'] || [],
  };

  return mappedNews;
}

export async function fetchNews(): Promise<NewsData[]> {
  // Return cached data if available
  if (newsLoaded) {
    return cachedNews;
  }

  const fields = [
    "id",
    "title",
    "description",
    "tenant",
    "date",
    "url",
    "sidebar",
    "meta_title",
    "feature_image.id",
    "feature_image.file_upload_url",
    "meta_keyword",
    "meta_description",
    "news_media.id",
    "news_media.file_upload_url"
  ];

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.news.search_read",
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
  const rawNews = response || [];

  // Transform raw response to match NewsData interface
  const mappedNews: NewsData[] = rawNews.map((news: any) => ({
    id: news.id,
    title: news.title || "",
    description: news.description || "",
    tenant: news.tenant,
    date: formatDate(news.date),
    url: news.url || "",
    sidebar: news.sidebar || false,
    meta_title: news.meta_title,
    meta_keyword: news.meta_keyword,
    meta_description: news.meta_description,
    feature_image: news['feature_image.'],
    news_media: news['news_media.'] || [],
  }));

  cachedNews = mappedNews;
  newsLoaded = true;
  return cachedNews;
}

export function clearNewsCache(): void {
  cachedNews = [];
  newsLoaded = false;
}