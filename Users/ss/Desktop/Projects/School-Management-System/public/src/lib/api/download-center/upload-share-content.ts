import { trytonApiCall } from "@/lib/utils";

export interface Content {
  id: number;
  title: string;
  description: string;
  content_type: number;
  class_: number;
  section: number;
  document_upload?: string;
  document_filename?: string;
  file_size?: number;
  file_type?: string;
  youtube_url?: string;
  upload_date: string;
}

export interface ContentListResponse {
  result: Content[];
  count: number;
}

export interface ShareRecipientData {
  share_type: "group" | "class" | "individual";
  share_date: string;
  valid_upto?: string;
  group_role?: string; // For group type: "Students", "Guardians", "Admin", etc.
  class_?: number; // For class type
  section?: number; // For class type
  individual_user?: number; // For individual type
}

export interface ShareContentRequest {
  contentId: number;
  shareType: "group" | "class" | "individual";
  recipients: string[]; // Group roles like ["Students", "Teacher"]
  shareDate: string;
  validUpto?: string;
  classId?: number; // Required for class type
  sectionId?: number; // Required for class type
}

export async function createContent({
  contentTypeId,
  documentUpload,
  documentFilename,
  fileSize,
  fileType,
  youtubeURL,
  thumbnail_upload,
  thumbnail_filename
}: {
  contentTypeId: number;
  documentUpload?: string;
  documentFilename?: string;
  fileSize?: number;
  fileType?: string;
  youtubeURL?: string;
  thumbnail_upload?: string;
  thumbnail_filename?: string; 
}): Promise<any> {
  const hasFile = documentUpload && documentFilename;
  const hasYouTubeLink = typeof youtubeURL === "string" && youtubeURL.trim() !== "";

  if (!hasFile && !hasYouTubeLink) {
    throw new Error("Either file upload or YouTube link is required");
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.create",
    id: 201,
    params: [
      [
        {
          content_type: contentTypeId,
          ...(hasFile && !thumbnail_upload && {
            document_upload: documentUpload,
            document_filename: documentFilename,
            file_size: fileSize || 0,
            file_type: fileType || "",
            thumbnail_upload: thumbnail_upload,
            thumbnail_upload_filename: thumbnail_filename
          }),
          ...(hasYouTubeLink && {
            video_url: youtubeURL!.trim(),
            thumbnail_upload: thumbnail_upload,
            thumbnail_upload_filename: thumbnail_filename
          }),
          ...(!hasYouTubeLink && thumbnail_upload && {
            video_upload: documentUpload,
            video_filename: documentFilename,
            file_size: fileSize || 0,
            file_type: fileType || "",
            thumbnail_upload: thumbnail_upload,
            thumbnail_upload_filename: thumbnail_filename
          })
        }
      ],
      {}
    ]
  };

  try {
    const response = await trytonApiCall(body);

    if (response?.error) {
      console.error("Create content error:", response.error);
    }

    return response;
  } catch (error: any) {
    console.error("Create content failed:", error);
  }
}

export async function listContents({
  offset = 0,
  limit = 12,
}: {
  offset?: number;
  limit?: number;
}): Promise<ContentListResponse> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.search_read",
    id: 202,
    params: [
      [["active", "=", true]],
      offset,
      limit,
      [["upload_date", "DESC"]],
      [
        "id",
        "content_type",
        "attachment_filename",
        "attachment_url",
        "file_type",
        "file_size",
        "uploaded_by.name",
        "upload_date",
        "video_url",
        "attachment_size",
        "thumbnail_url",
        "thumbnail_filename",
        "video_file_url",
        "video_file_filename"
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error("Fetch contents error:", response.error);
      throw new Error(response.error.message || "Failed to fetch contents");
    }

    const rawResult: any[] = Array.isArray(response) ? response : response?.result || [];
    const result = rawResult.map(item => ({
      ...item,
      uploaded_by: item["uploaded_by."]?.name || "Unknown",
      uploaded_by_id: item["uploaded_by."]?.id || null
    }));

    return {
      result,
      count: result.length,
    };
  } catch (error: any) {
    console.error("Fetch contents failed:", error);
    throw new Error(error.message || "Failed to fetch contents");
  }
}

export async function fetchContentCount() {
  const body = {
    jsonrpc: "2.0",
    id: 501,
    method: "model.school.content.search_count",
    params: [[], {}],
  };
  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error("Fetch content count error:", response.error);
      throw new Error(response.error.message || "Failed to fetch content count");
    }
    return response;
  } catch (error: any) {
    console.error("Fetch content count failed:", error);
    throw new Error(error.message || "Failed to fetch content count");
  }
}

export interface ContentType {
  id: number;
  name: string;
  description: string;
  active: boolean;
}

export async function updateContent(id: number, title?: string, description?: string): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.update",
    id: 203,
    params: [
      [id],
      {
        ...(title && { title }),
        ...(description && { description })
      },
      {}
    ]
  };
  const response = await trytonApiCall(body);
  if (response?.error) {
    console.error("Update content error:", response.error);
    throw new Error(response.error.message || "Failed to update content");
  }
  return response;
}

export async function deleteContent(ids: number[]): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.delete",
    id: 204,
    params: [ids, {}]
  };
  const response = await trytonApiCall(body);
  if (response?.error) {
    console.error("Delete content error:", response.error);
    throw new Error(response.error.message || "Failed to delete content");
  }
  return response;
}

export async function shareContent({
  title,
  description = "",
  shareDate,
  validUpto = "",
  sendTo,
  recipients,
  contentId,
  classId,
  sectionId,
  individual_pair = []
}: {
  title: string;
  description?: string;
  shareDate: string;
  validUpto?: string;
  sendTo: "group" | "class" | "individual";
  recipients: string[];
  contentId: number[];
  classId?: number;
  sectionId?: number;
  individual_pair?: { user: string; role: string }[];
}) {
  let shareData: any[] = [];

  const normalizedPair = individual_pair.map(item => ({
    user: Number(item.user),
    role:
      item.role === "accountant" ? "Accountant"
      : item.role === "librarian" ? "Librarian"
      : item.role === "admin" ? "IT Admin"
      : item.role === "students" ? "Student"
      : item.role === "guardians" ? "Parent"
      : item.role === "teacher" ? "Teacher"
      : item.role === "receptionist" ? "Receptionist" : item.role
    }));

  if (sendTo === "group") {
    const payload = {
      share_type: "group",
      share_date: shareDate,
      ...(title && { title }),
      ...(description && { description }),
      group_roles: recipients,
      contents: [["add", contentId.map(Number)]],
      ...(validUpto ? { valid_upto: validUpto } : {}),
    };
    shareData.push(payload);
  } else if (sendTo === "class") {
    const payload = {
      share_type: "class",
      share_date: shareDate,
      ...(title && { title }),
      ...(description && { description }),
      class_sections: [
        [
          "create",
          recipients?.map(section => ({
            class_: classId,
            section: Number(section),
          })) || [],
        ],
      ],
      contents: [["add", contentId.map(Number)]],
      ...(validUpto ? { valid_upto: validUpto } : {}),
    };
    shareData.push(payload);
  } else {
    const payload = {
      share_type: "individual",
      share_date: shareDate,
      ...(title && { title }),
      ...(description && { description }),
      individual_recipients: [["create", normalizedPair]],
      contents: [["add", contentId.map(Number)]],
      ...(validUpto ? { valid_upto: validUpto } : {}),
    };
    shareData.push(payload);
  }

  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "model.school.content.share.recipient.create",
    params: [shareData, {}],
  };

  return trytonApiCall(body);
}


export async function fetchClasses() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], 
      [
        "id",
        "name",
        "code",
        "description",
        "sections.name", 
      ],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

export async function deleteSharedContent(ids: number): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.share.recipient.delete",
    id: 204,
    params: [[ids], {}]
  };
  const response = await trytonApiCall(body);
  if (response?.error) {
    console.error("Delete content error:", response.error);
    throw new Error(response.error.message || "Failed to delete content");
  }
  return response;
}

export async function fetchStudents(searchQuery: string = "") {
  const domain = searchQuery
    ? [["first_name", "ilike", `%${searchQuery}%`]]
    : [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    params: [
      domain, 
      0,
      null,
      [["id", "desc"]],
      ["id", "first_name", "last_name"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

export async function fetchParents(searchQuery: string = "") {
  const domain = searchQuery
    ? [["guardian_name", "ilike", `%${searchQuery}%`]]
    : [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.parent.search_read",
    params: [
      domain, 
      0,
      null,
      [["id", "desc"]],
      ["id", "guardian_name"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

export async function fetchTeachers(searchQuery: string = "", individualType: string) {
  const domain = searchQuery
    ? [["role.name","=",`${individualType}`], ["first_name", "ilike", `%${searchQuery}%`]]
    : ["role.name","=",`${individualType}`];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.staff.search_read",
    params: [
      domain, 
      0,
      null,
      [["id", "desc"]],
      ["id","role.name", "first_name", "last_name", "staff_id"],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

export async function fetchAccountant() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]], 
      [
            "id",
            "first_name",
            "last_name" 
      ],
      {},
    ],
  };

  const data = await trytonApiCall(body);
  return data;
}

export async function fetchRoles() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.role.search_read',
    id: 1,
    params: [
      [],
      0,
      null,
      null,
      ['id', 'name'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function fetchIndividualRecepients(individual_recepients: []) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.share.individual.read',
    id: 2,
    params: [
      individual_recepients,
      ["id","role","user.name","recipient_reference","student_roll_no","staff_code"],
    {}
    ],
  };
  return trytonApiCall(body);
}

export async function fetchShareList({
  offset = 0,
  limit = 20,
  search = "",
}: {
  offset?: number;
  limit?: number;
  search?: string;
}): Promise<ContentListResponse> {
  const tenant = Number(localStorage.getItem("tenantIDs"));
  const domain =
    search && search.trim() !== ""
      ? 
      [
        "AND",
        [
          ["tenant", "=", tenant],
          [
            "OR",
            ["title", "ilike", `%${search}%`],
            ["description", "ilike", `%${search}%`],
            ["share_type", "ilike", `%${search}%`],
          ]
        ]
      ]
      : [["tenant", "=", tenant]];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.share.recipient.search_read",
    id: 202,
    params: [
      domain,
      offset,
      limit,
      [["share_date", "DESC"]],
      [
        "id",
        "title",
        "share_type",
        "share_date",
        "valid_upto",
        "tenant",
        "description",
        "contents.thumbnail_url",
        "contents.attachment_url",
        "contents.attachment_filename",
        "class_sections.class_.name",
        "class_sections.section.name",
        "group_roles",
        "contents.thumbnail_filename",
        "contents.video_url",
        "contents.video_file_url",
        "contents.video_file_filename",
        "shared_by.name",
        "individual_recipients",
      ],
      {},
    ],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error("Fetch contents error:", response.error);
      throw new Error(response.error.message || "Failed to fetch contents");
    }

    const rawResult = Array.isArray(response)
      ? response
      : response?.result || [];

    const normalized = await Promise.all(
      rawResult.map(async (item: any) => {
        let individualRecipients: any[] = [];
        if (item.individual_recipients?.length) {
          try {
            const res = await fetchIndividualRecepients(
              item.individual_recipients
            );
            const rawRecipients = Array.isArray(res)
              ? res
              : res?.result || [];
            individualRecipients = rawRecipients.map((r: any) => ({
              id: r.id,
              role: r.role,
              staff_code: r.staff_code,
              recipient_reference: r.recipient_reference,
              student_roll_no: r.student_roll_no,
              user_id: r["user."]?.id || null,
              user_name: r["user."]?.name || null,
            }));
          } catch (err) {
            console.error("Failed to fetch individual recipients:", err);
          }
        }

        return {
          id: item.id,
          title: item.title,
          description: item.description,
          share_type: item.share_type,
          tenant: item.tenant,
          share_date: item.share_date
            ? `${item.share_date.year}-${String(item.share_date.month).padStart(
                2,
                "0"
              )}-${String(item.share_date.day).padStart(2, "0")}`
            : null,
          valid_upto: item.valid_upto
            ? `${item.valid_upto.year}-${String(item.valid_upto.month).padStart(
                2,
                "0"
              )}-${String(item.valid_upto.day).padStart(2, "0")}`
            : null,
          shared_by: item["shared_by."]?.name,
          group_roles: item.group_roles || [],
          class_sections: (item["class_sections."] || []).map((cls: any) => ({
            id: cls.id,
            class_name: cls["class_."]?.name,
            section_name: cls["section."]?.name,
          })),
          individual_recipients: individualRecipients,
          contents: (item["contents."] || []).map((c: any) => ({
            id: c.id,
            thumbnail_url: c.thumbnail_url,
            thumbnail_filename: c.thumbnail_filename,
            attachment_url: c.attachment_url,
            attachment_filename: c.attachment_filename,
            video_url: c.video_url,
            video_file_url: c.video_file_url,
            video_file_filename: c.video_file_filename,
          })),
        };
      })
    );

    return {
      result: normalized,
      count: normalized.length,
    };
  } catch (error: any) {
    console.error("Fetch contents failed:", error);
    throw new Error(error.message || "Failed to fetch contents");
  }
}


export async function fetchShareListCount(search = "") {
  const tenant = Number(localStorage.getItem("tenantIDs"));
  const domain =
    search && search.trim() !== ""
      ? 
      [
        "AND",
        [
          ["tenant", "=", tenant],
          [
            "OR",
            ["title", "ilike", `%${search}%`],
            ["description", "ilike", `%${search}%`],
            ["share_type", "ilike", `%${search}%`],
          ]
        ]
      ]
      : [["tenant", "=", tenant]];
  const body = {
    jsonrpc: "2.0",
    id: 501,
    method: "model.school.content.share.recipient.search_count",
    params: [domain, {}],
  };
  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error("Fetch content count error:", response.error);
      throw new Error(response.error.message || "Failed to fetch content count");
    }
    return response;
  } catch (error: any) {
    console.error("Fetch content count failed:", error);
    throw new Error(error.message || "Failed to fetch content count");
  }
}

export async function generateUrl({
  title,
  contentIds,
  shareDate,
  validUpto
}: {
  title: string;
  contentIds: number[];
  shareDate: string;
  validUpto?: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.share.url.generate_share_url",
    id: 205,
    params: [title, contentIds, shareDate, validUpto,localStorage.getItem("tenantIDs") || {}, {}], 
  };

  try {
    const response = await trytonApiCall(body);

    if (response?.error) {
      console.error("Generate share URL error:", response.error);
      throw new Error(response.error.message || "Failed to generate share URL");
    }

    return response;
  } catch (error: any) {
    console.error("Generate share URL failed:", error);
    throw new Error(error.message || "Failed to generate share URL");
  }
}

export async function fetchSharedContentForURL({
  shareToken
}: {
  shareToken: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.content.share.url.get_shared_content",
    id: 205,
    params: [shareToken, {}],
  };

  try {
    const response = await trytonApiCall(body);

    if (response?.error) {
      console.error("Fetch shared content error:", response.error);
      throw new Error(response.error.message || "Failed to fetch shared content");
    }

    return {
      shareInfo: response.share_info,
      contents: response.contents,
    };
  } catch (error: any) {
    console.error("Fetch shared content failed:", error);
    throw new Error(error.message || "Failed to fetch shared content");
  }
}