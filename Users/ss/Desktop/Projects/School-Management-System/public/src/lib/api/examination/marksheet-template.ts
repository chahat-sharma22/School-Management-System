import { trytonApiCall } from '@/lib/utils';
import http from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";

export interface MarksheetTemplate {
  id: number;
  name: string;
  body_text?: string;
  printing_date?: string;
  exam_name?: string;
  school_name?: string;
  exam_center?: string;
  footer_text?: string;
  show_name?: boolean;
  show_father_name?: boolean;
  show_mother_name?: boolean;
  show_date_of_birth?: boolean;
  show_admission_no?: boolean;
  show_roll_number?: boolean;
  show_exam_session?: boolean;
  show_division?: boolean;
  show_rank?: boolean;
  show_remark?:boolean;
  show_photo?: boolean;
  show_class?: boolean;
  show_section?: boolean;
  left_logo?: string;
  left_logo_filename?: string;
  right_logo?: string;
  right_logo_filename?: string;
  left_sign?: string;
  left_sign_filename?: string;
  right_sign?: string;
  right_sign_filename?: string;
  middle_sign?: string;
  middle_sign_filename?: string;
  background_image?: string;
  background_image_url?: string;
  background_image_filename?: string;
  header_image?: string;
  header_image_url?: string;
  header_image_filename?: string;
  is_active?: boolean;
}

export async function fetchMarksheetTemplates(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.marksheet.template.search_read',
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]], 
      [
        "id", "name", "body_text", "printing_date", "exam_name", "school_name", "exam_center", "footer_text",
        "show_name", "show_father_name", "show_mother_name", "show_date_of_birth", "show_admission_no",
        "show_roll_number", "show_exam_session", "show_division", "show_rank", "show_remark", "show_photo", "show_class", "show_section",
        "left_logo_url", "left_logo_filename", "right_logo_url", "right_logo_filename", "header_image_url", "header_image_filename",
        "left_sign_url", "left_sign_filename", "background_image_url", "background_image_filename", "is_active", "right_sign_url", "right_sign_filename", "middle_sign_url", "middle_sign_filename"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}


export async function fetchMarksheetTemplatesForDownload() {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.marksheet.template.search_read',
    params: [
      [],
      0,
      null,
      [["id", "desc"]], 
      [
        "id", "name", "body_text", "printing_date", "exam_name", "school_name", "exam_center", "footer_text",
        "show_name", "show_father_name", "show_mother_name", "show_date_of_birth", "show_admission_no",
        "show_roll_number", "show_exam_session", "show_division", "show_rank", "show_remark", "show_photo", "show_class", "show_section",
        "left_logo_url", "left_logo_filename", "right_logo_url", "right_logo_filename", "header_image_url", "header_image_filename",
        "left_sign_url", "left_sign_filename", "background_image_url", "background_image_filename", "is_active", "right_sign_url", "right_sign_filename", "middle_sign_url", "middle_sign_filename"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}
export async function fetchMarksheetTemplatePreviewHTML(id: number): Promise<string> {
  const { serverBaseUrl } = await import("@/shared/lib/utils/config");
  const response = await http.post(`${serverBaseUrl}//api/marksheet/view-template/`, { id });
  const extended = response?.data as ExtendedResponse<any> | undefined;
  // Prefer explicit htmlText field; fallback if API returns raw HTML string
  const htmlFromField = extended?.data?.htmlText;
  const htmlFromData = typeof extended?.data === "string" ? extended?.data : undefined;
  return htmlFromField ?? htmlFromData ?? "";
}


export async function fetchMarksheetTemplatesCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.marksheet.template.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateMarksheetTemplate({
  id,
  is_active
}: {
  id: number;
  is_active: boolean;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 503,
    method: 'model.school.marksheet.template.write',
    params: [
      [id],
      {
        is_active
      },
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function createMarksheetTemplate(data: {
    name: string;
    body_text?: string;
    printing_date?: string;
    exam_name?: string;
    school_name?: string;
    exam_center?: string;
    footer_text?: string;
    show_name?: boolean;
    show_father_name?: boolean;
    show_mother_name?: boolean;
    show_date_of_birth?: boolean;
    show_admission_no?: boolean;
    show_roll_number?: boolean;
    show_exam_session?: boolean;
    show_division?: boolean;
    show_rank?: boolean;
    show_remark?:boolean;
    show_photo?: boolean;
    show_class?: boolean;
    show_section?: boolean;
    left_logo?: string;
    left_logo_filename?: string;
    right_logo?: string;
    right_logo_filename?: string;
    left_sign?: string;
    left_sign_filename?: string;
    right_sign?: string;
    right_sign_filename?: string;
    middle_sign?: string;
    middle_sign_filename?: string;
    background_image?: string;
    background_image_url?: string;
    background_image_filename?: string;
    header_image?: string;
    header_image_url?: string;
    header_image_filename?: string;
    is_active?: boolean;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 505,
    method: 'model.school.marksheet.template.create',
    params: [
      [data],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateMarksheetTemplateFull(data: {
  id: number;
  name?: string;
  body_text?: string;
  printing_date?: string;
  exam_name?: string;
  school_name?: string;
  exam_center?: string;
  footer_text?: string;
  show_name?: boolean;
  show_father_name?: boolean;
  show_mother_name?: boolean;
  show_date_of_birth?: boolean;
  show_admission_no?: boolean;
  show_roll_number?: boolean;
  show_exam_session?: boolean;
  show_division?: boolean;
  show_rank?: boolean;
  show_remark?: boolean;
  show_photo?: boolean;
  show_class?: boolean;
  show_section?: boolean;
  left_logo?: string;
  left_logo_filename?: string;
  right_logo?: string;
  right_logo_filename?: string;
  left_sign?: string;
  left_sign_filename?: string;
  right_sign?: string;
  right_sign_filename?: string;
  middle_sign?: string;
  middle_sign_filename?: string;
  background_image?: string;
  background_image_filename?: string;
  header_image?: string;
  header_image_filename?: string;
  is_active?: boolean;
}) {
  const { id, ...updateData } = data;
  const body = {
    jsonrpc: '2.0',
    id: 506,
    method: 'model.school.marksheet.template.write',
    params: [
      [id],
      updateData,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function getMarksheetTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 507,
    method: 'model.school.marksheet.template.read',
    params: [
      [id],
      [
        "id", "name", "body_text", "printing_date", "exam_name", "school_name", "exam_center", "footer_text",
        "show_name", "show_father_name", "show_mother_name", "show_date_of_birth", "show_admission_no",
        "show_roll_number", "show_exam_session", "show_division", "show_rank", "show_remark", "show_photo", "show_class", "show_section",
        "left_logo_url", "left_logo_filename", "right_logo_url", "right_logo_filename", "header_image_url", "header_image_filename",
        "left_sign_url", "left_sign_filename", "background_image_url", "background_image_filename", "is_active", "right_sign_url", "right_sign_filename", "middle_sign_url", "middle_sign_filename"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function deleteMarksheetTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.marksheet.template.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}

// File edit helpers

export interface MarksheetTemplateFileUpdateOptions {
  id: number;
  leftLogo?: { content: string; filename: string };
  rightLogo?: { content: string; filename: string };
  leftSign?: { content: string; filename: string };
  rightSign?: { content: string; filename: string };
  middleSign?: { content: string; filename: string };
  headerImage?: { content: string; filename: string };
  backgroundImage?: { content: string; filename: string };
  removeLeftLogo?: boolean;
  removeRightLogo?: boolean;
  removeLeftSign?: boolean;
  removeRightSign?: boolean;
  removeMiddleSign?: boolean;
  removeBackgroundImage?: boolean;
  removeHeaderImage?: boolean
}

function buildMarksheetTemplateFileUpdatePayload(options: MarksheetTemplateFileUpdateOptions) {
  const updateData: Record<string, string | boolean> = {};

  if (options.removeLeftLogo) {
    updateData.left_logo = false;
    updateData.left_logo_filename = false;
  } else if (options.leftLogo) {
    updateData.left_logo = options.leftLogo.content;
    updateData.left_logo_filename = options.leftLogo.filename;
  }

  if (options.removeRightLogo) {
    updateData.right_logo = false;
    updateData.right_logo_filename = false;
  } else if (options.rightLogo) {
    updateData.right_logo = options.rightLogo.content;
    updateData.right_logo_filename = options.rightLogo.filename;
  }

  if (options.removeLeftSign) {
    updateData.left_sign = false;
    updateData.left_sign_filename = false;
  } else if (options.leftSign) {
    updateData.sign = options.leftSign.content;
    updateData.sign_filename = options.leftSign.filename;
  }

  if (options.removeRightSign) {
    updateData.right_sign = false;
    updateData.right_sign_filename = false;
  } else if (options.rightSign) {
    updateData.sign = options.rightSign.content;
    updateData.sign_filename = options.rightSign.filename;
  }

  if (options.removeMiddleSign) {
    updateData.middle_sign = false;
    updateData.middle_sign_filename = false;
  } else if (options.middleSign) {
    updateData.sign = options.middleSign.content;
    updateData.sign_filename = options.middleSign.filename;
  }

  if (options.removeBackgroundImage) {
    updateData.background_image = false;
    updateData.background_image_filename = false;
  } else if (options.backgroundImage) {
    updateData.background_image = options.backgroundImage.content;
    updateData.background_image_filename = options.backgroundImage.filename;
  }

  if (options.removeHeaderImage) {
    updateData.header_image = false;
    updateData.header_image_filename = false;
  } else if (options.headerImage) {
    updateData.background_image = options.headerImage.content;
    updateData.background_image_filename = options.headerImage.filename;
  }

  return updateData;
}

export async function updateMarksheetTemplateFiles(options: MarksheetTemplateFileUpdateOptions) {
  const { id } = options;
  const updateData = buildMarksheetTemplateFileUpdatePayload(options);

  const body = {
    jsonrpc: '2.0',
    id: 508,
    method: 'model.school.marksheet.template.write',
    params: [
      [id],
      updateData,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function clearMarksheetTemplateFiles(
  id: number,
  opts: {
    leftLogo?: boolean;
    rightLogo?: boolean;
    middleSign?: boolean;
    backgroundImage?: boolean;
    headerImage?: boolean;
    leftSign?: boolean;
    rightSign?: boolean
  }
) {
  const body = {
    jsonrpc: '2.0',
    id: 509,
    method: 'model.school.marksheet.template.write',
    params: [
      [id],
      {
        ...(opts.leftLogo ? { left_logo: false, left_logo_filename: false } : {}),
        ...(opts.rightLogo ? { right_logo: false, right_logo_filename: false } : {}),
        ...(opts.leftSign ? { left_sign: false, left_sign_filename: false } : {}),
        ...(opts.rightSign ? { right_sign: false, right_sign_filename: false } : {}),
        ...(opts.middleSign ? { middle_sign: false, middle_sign_filename: false } : {}),
        ...(opts.backgroundImage ? { background_image: false, background_image_filename: false } : {}),
        ...(opts.headerImage ? { header_image: false, header_image_filename: false } : {})
      },
      {}
    ]
  };
  return trytonApiCall(body);
}