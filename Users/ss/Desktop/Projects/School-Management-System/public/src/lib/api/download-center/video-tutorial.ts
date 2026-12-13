import { trytonApiCall } from '@/lib/utils';

export async function createVideoTutorial(
  title: string,
  description: string,
  classId: number,
  sectionIds: number[], // Changed to accept array of section IDs
  videoUrl: string,
  subject?: string,
  topic?: string,
  thumbnailUpload?: string,
  thumbnailFilename?: string
) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.video.tutorial.create',
    id: 301,
    params: [
      [
        {
          title,
          description,
          class_: classId,
          sections: ['add', sectionIds], // Modified to handle multiple sections
          video_url: videoUrl,
          ...(subject && { subject }),
          ...(topic && { topic }),
          ...(thumbnailUpload && { thumbnail_upload: thumbnailUpload }),
          ...(thumbnailFilename && { thumbnail_upload_filename: thumbnailFilename }),
        },
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listVideoTutorials({
  classId,
  sectionId,
  searchQuery,
  offset = 0,
  limit = 10,
}: {
  classId?: number | null;
  sectionId?: number | null;
  searchQuery?: string | null;
  offset?: number;
  limit?: number;
}) {
  const filters: any[] = [["active", "=", true]];

  if (classId && classId !== 0) {
    filters.push(["class_", "=", classId]);
  }
  if (sectionId && sectionId !== 0) {
    filters.push(["sections", "=", sectionId]);
  }
  if (searchQuery && searchQuery.trim() !== "") {
    filters.push(["title", "ilike", `%${searchQuery}%`]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.video.tutorial.search_read",
    id: 302,
    params: [
      filters,
      offset,
      limit,
      [["upload_date", "DESC"]],
      [
        "id",
        "title",
        "subject",
        "topic",
        "video_url",
        "thumbnail_url",
        "upload_date",
        "view_count",
        "tenant.name",
        'class_',
        'sections',
        'description'

      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error("Fetch video tutorials error:", response.error);
      throw new Error(
        response.error.message || "Failed to fetch video tutorials"
      );
    }

    const result = Array.isArray(response)
      ? response
      : response?.result || [];

    // Count query
    let count;
    try {
      const countBody = {
        jsonrpc: "2.0",
        method: "model.school.video.tutorial.search_count",
        id: 3022,
        params: [filters, {}],
      };
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || result.length;
    } catch (countError: any) {
      console.warn("Count method failed, using result length:", countError);
      count = result.length;
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error("Fetch video tutorials failed:", error);
    throw new Error(
      `Failed to fetch video tutorials: ${error.message || "Unknown error"}`
    );
  }
}

export async function readVideoTutorial(id: number) {
  // Validate input
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid ID: Must be a positive integer');
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.video.tutorial.read',
    id: 3024,
    params: [
      [id],
      ['id', 'title', 'description', 'class_', 'sections', 'subject', 'topic', 'video_url', 'thumbnail_url', 'upload_date', 'view_count', 'thumbnail_filename', 'class_.name'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateVideoTutorial(
  id: number,
  title: string,
  description: string,
  classId: number,
  sectionIds: number[],
  videoUrl: string,
  subject?: string,
  topic?: string,
  thumbnailUpload?: string,
  thumbnailFilename?: string
) {
  // Validate inputs
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid ID: Must be a positive integer');
  }
  if (!title || typeof title !== 'string') {
    throw new Error('Invalid title: Must be a non-empty string');
  }

  const values = {
    title,
    description,
    class_: classId,
    video_url: videoUrl,
    sections: [['add', sectionIds]],
    ...(subject && { subject }),
    ...(topic && { topic }),
    ...(thumbnailUpload && { thumbnail_upload: thumbnailUpload }),
    ...(thumbnailFilename && { thumbnail_upload_filename: thumbnailFilename }),
  };

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.video.tutorial.write',
    id: 303,
    params: [
      [id],
      values,
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteVideoTutorial(id: number) {
  // Validate input
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid ID: Must be a positive integer');
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.video.tutorial.delete',
    id: 304,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function incrementVideoView(id: number) {
  // Validate input
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('Invalid ID: Must be a positive integer');
  }

  const body = {
    jsonrpc: '2.0',
    method: 'model.school.video.tutorial.increment_video_view',
    id: 307,
    params: [id, {}],
  };
  return trytonApiCall(body);
}