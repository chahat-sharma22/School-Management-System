// eventApi.ts
import { trytonApiCall } from "@/lib/utils";

export interface CreateEventData {
  title: string;
  venue?: string;
  event_start_date: string;
  event_end_date: string;
  description: string;
  featured_image?: number | null;
  media?: number[];
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
  sidebar?: boolean;
}

export interface EventData {
  id: number;
  event_start_date: string;
  venue: string;
  event_end_date: string;
  title: string;
  description: string;
  url?: string;
  sidebar?: boolean;
  media?: {
    id?: number;
    file_upload_url?: string;
  }[];
  featured_image?: {
    id?: number;
    file_upload_url?: string;
  };
  meta_title?: string;
  meta_keyword?: string;
  meta_description?: string;
}

let cachedEvents: EventData[] = [];
let eventsLoaded: boolean = false;

function formatDate(dateObj: any): string {
  if (!dateObj || dateObj.__class__ !== "date") return "";
  const { year, month, day } = dateObj;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export async function createEvent(eventData: CreateEventData): Promise<void> {
  const createData: any = {
    title: eventData.title,
    event_start_date: eventData.event_start_date,
    event_end_date: eventData.event_end_date,
    description: eventData.description,
    tenant: Number(localStorage.getItem('tenantIDs')),
    sidebar: eventData.sidebar ?? false,
  };

  if (eventData.venue !== undefined) createData.venue = eventData.venue;

  if (eventData.featured_image !== undefined) createData.featured_image = eventData.featured_image;

  if (eventData.meta_title !== undefined) createData.meta_title = eventData.meta_title;
  if (eventData.meta_keyword !== undefined) createData.meta_keyword = eventData.meta_keyword;
  if (eventData.meta_description !== undefined) createData.meta_description = eventData.meta_description;

  if (eventData.media && eventData.media.length > 0) {
    createData.media = [["add", eventData.media]];
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.cms.event.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after creation
  eventsLoaded = false;
}

export async function updateEvent(id: number, eventData: Partial<CreateEventData>): Promise<void> {
  const changes: any = {};

  if ('title' in eventData) changes.title = eventData.title;
  if ('venue' in eventData) changes.venue = eventData.venue;
  if ('event_start_date' in eventData) changes.event_start_date = eventData.event_start_date;
  if ('event_end_date' in eventData) changes.event_end_date = eventData.event_end_date;
  if ('description' in eventData) changes.description = eventData.description;
  if ('sidebar' in eventData) changes.sidebar = eventData.sidebar ?? false;
  if ('featured_image' in eventData) changes.featured_image = eventData.featured_image;
  if ('meta_title' in eventData) changes.meta_title = eventData.meta_title;
  if ('meta_keyword' in eventData) changes.meta_keyword = eventData.meta_keyword;
  if ('meta_description' in eventData) changes.meta_description = eventData.meta_description;

  let needFetch = false;
  if ('media' in eventData) {
    needFetch = true;
  }

  let current: EventData | null = null;
  if (needFetch) {
    current = await fetchEventById(id);
    if (!current) {
      throw new Error('Event not found');
    }
  }

  if ('media' in eventData) {
    const currentMediaIds = current!.media?.map(m => m.id!) || [];
    const newMediaIds = eventData.media || [];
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

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.cms.event.write",
    params: [
      [id],
      changes,
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after update
  eventsLoaded = false;
}

export async function deleteEvent(id: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.cms.event.delete",
    params: [
      [id],
      {},
    ],
  };

  await trytonApiCall(payload);
  // Invalidate cache after deletion
  eventsLoaded = false;
}

export async function fetchEventById(id: number): Promise<EventData | null> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.cms.event.search_read",
    params: [
      [["id", "=", id]],
      0,
      null,
      null,
      [
        "id",
        "event_start_date",
        "event_end_date",
        "title",
        "venue",
        "description",
        "url",
        "sidebar",
        "featured_image.id",
        "featured_image.file_upload_url",
        "media.id",
        "media.file_upload_url",
        "meta_title",
        "meta_keyword",
        "meta_description"
      ],
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  if (!response || response.length === 0) return null;

  const rawEvent = response[0];

  // Transform raw response to match EventData interface
  const featuredImage = rawEvent['featured_image.'];
  const mediaDetails = rawEvent['media.'] || [];

  const mappedEvent: EventData = {
    id: rawEvent.id,
    event_start_date: formatDate(rawEvent.event_start_date),
    event_end_date: formatDate(rawEvent.event_end_date),
    venue: rawEvent.venue || "",
    title: rawEvent.title || "",
    description: rawEvent.description || "",
    url: rawEvent.url,
    sidebar: rawEvent.sidebar || false,
    featured_image: featuredImage ? {
      id: featuredImage.id,
      file_upload_url: featuredImage.file_upload_url
    } : undefined,
    media: mediaDetails.map((m: any) => ({
      id: m.id,
      file_upload_url: m.file_upload_url
    })),
    meta_title: rawEvent.meta_title,
    meta_keyword: rawEvent.meta_keyword,
    meta_description: rawEvent.meta_description,
  };

  return mappedEvent;
}

export async function fetchEvents(): Promise<EventData[]> {
  // Return cached data if available
  if (eventsLoaded) {
    return cachedEvents;
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.cms.event.search_read",
    params: [
      [],
      0,
      null,
      null,
      [
        "id",
        "event_start_date",
        "event_end_date",
        "title",
        "venue",
        "description",
        "url",
        "sidebar",
        "featured_image.id",
        "featured_image.file_upload_url",
        "media.id",
        "media.file_upload_url",
        "meta_title",
        "meta_keyword",
        "meta_description"
      ],
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  const rawEvents = response || [];

  // Transform raw response to match EventData interface
  const mappedEvents: EventData[] = rawEvents.map((event: any) => {
    const featuredImage = event['featured_image.'];
    const mediaDetails = event['media.'] || [];

    return {
      id: event.id,
      event_start_date: formatDate(event.event_start_date),
      event_end_date: formatDate(event.event_end_date),
      venue: event.venue || "",
      title: event.title || "",
      description: event.description || "",
      url: event.url,
      sidebar: event.sidebar || false,
      featured_image: featuredImage ? {
        id: featuredImage.id,
        file_upload_url: featuredImage.file_upload_url
      } : undefined,
      media: mediaDetails.map((m: any) => ({
        id: m.id,
        file_upload_url: m.file_upload_url
      })),
      meta_title: event.meta_title,
      meta_keyword: event.meta_keyword,
      meta_description: event.meta_description,
    };
  });

  cachedEvents = mappedEvents;
  eventsLoaded = true;
  return cachedEvents;
}

export function clearEventsCache(): void {
  cachedEvents = [];
  eventsLoaded = false;
}