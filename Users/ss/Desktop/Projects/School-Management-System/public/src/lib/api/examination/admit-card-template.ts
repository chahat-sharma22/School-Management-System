import { trytonApiCall } from '@/lib/utils';
import http from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";

export interface AdmitCardTemplate {
  id: number;
  name: string;
  heading?: string;
  title?: string;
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
  show_address?: boolean;
  show_gender?: boolean;
  show_photo?: boolean;
  show_class?: boolean;
  show_section?: boolean;
  left_logo?: string;
  left_logo_filename?: string;
  right_logo?: string;
  right_logo_filename?: string;
  sign?: string;
  sign_filename?: string;
  background_image?: string;
  background_image_url?: string;
  background_image_filename?: string;
  is_active?: boolean;
}

export async function fetchAdmitCardTemplates(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.admit.card.template.search_read',
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]], 
      [
        "id", "name", "heading", "title", "exam_name", "school_name", "exam_center", "footer_text",
        "show_name", "show_father_name", "show_mother_name", "show_date_of_birth", "show_admission_no",
        "show_roll_number", "show_address", "show_gender", "show_photo", "show_class", "show_section",
        "left_logo_url", "left_logo_filename", "right_logo_url", "right_logo_filename", 
        "sign_url", "sign_filename", "background_image_url", "background_image_filename", "is_active"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchAdmitCardTemplatePreviewHTML(id: number): Promise<string> {
  const { serverBaseUrl } = await import("@/shared/lib/utils/config");
  const response = await http.post(`${serverBaseUrl}//api/admit-card/view-template/`, { id });
  const extended = response?.data as ExtendedResponse<any> | undefined;
  // Prefer explicit htmlText field; fallback if API returns raw HTML string
  const htmlFromField = extended?.data?.htmlText;
  const htmlFromData = typeof extended?.data === "string" ? extended?.data : undefined;
  return htmlFromField ?? htmlFromData ?? "";
}


export async function fetchAdmitCardTemplatesCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.admit.card.template.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateAdmitCardTemplate({
  id,
  is_active
}: {
  id: number;
  is_active: boolean;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 503,
    method: 'model.school.admit.card.template.write',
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

export async function createAdmitCardTemplate(data: {
  name: string;
  heading?: string;
  title?: string;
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
  show_address?: boolean;
  show_gender?: boolean;
  show_photo?: boolean;
  show_class?: boolean;
  show_section?: boolean;
  left_logo?: string;
  left_logo_filename?: string;
  right_logo?: string;
  right_logo_filename?: string;
  sign?: string;
  sign_filename?: string;
  background_image?: string;
  background_image_filename?: string;
  is_active?: boolean;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 505,
    method: 'model.school.admit.card.template.create',
    params: [
      [data],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateAdmitCardTemplateFull(data: {
  id: number;
  name?: string;
  heading?: string;
  title?: string;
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
  show_address?: boolean;
  show_gender?: boolean;
  show_photo?: boolean;
  show_class?: boolean;
  show_section?: boolean;
  left_logo?: string;
  left_logo_filename?: string;
  right_logo?: string;
  right_logo_filename?: string;
  sign?: string;
  sign_filename?: string;
  background_image?: string;
  background_image_filename?: string;
  is_active?: boolean;
}) {
  const { id, ...updateData } = data;
  const body = {
    jsonrpc: '2.0',
    id: 506,
    method: 'model.school.admit.card.template.write',
    params: [
      [id],
      updateData,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function getAdmitCardTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 507,
    method: 'model.school.admit.card.template.read',
    params: [
      [id],
      [
        "id", "name", "heading", "title", "exam_name", "school_name", "exam_center", "footer_text",
        "show_name", "show_father_name", "show_mother_name", "show_date_of_birth", "show_admission_no",
        "show_roll_number", "show_address", "show_gender", "show_photo", "show_class", "show_section",
         "left_logo_url", "left_logo_filename", "right_logo_url", "right_logo_filename", 
         "sign_url", "sign_filename", "background_image_url", "background_image_filename", "is_active"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function deleteAdmitCardTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.admit.card.template.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}

// File edit helpers

export interface AdmitCardTemplateFileUpdateOptions {
  id: number;
  // When provided, these will replace existing values
  leftLogo?: { content: string; filename: string };
  rightLogo?: { content: string; filename: string };
  sign?: { content: string; filename: string };
  backgroundImage?: { content: string; filename: string };
  // When true, the respective field will be cleared by sending false
  removeLeftLogo?: boolean;
  removeRightLogo?: boolean;
  removeSign?: boolean;
  removeBackgroundImage?: boolean;
}

function buildAdmitCardTemplateFileUpdatePayload(options: AdmitCardTemplateFileUpdateOptions) {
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

  if (options.removeSign) {
    updateData.sign = false;
    updateData.sign_filename = false;
  } else if (options.sign) {
    updateData.sign = options.sign.content;
    updateData.sign_filename = options.sign.filename;
  }

  if (options.removeBackgroundImage) {
    updateData.background_image = false;
    updateData.background_image_filename = false;
  } else if (options.backgroundImage) {
    updateData.background_image = options.backgroundImage.content;
    updateData.background_image_filename = options.backgroundImage.filename;
  }

  return updateData;
}

export async function updateAdmitCardTemplateFiles(options: AdmitCardTemplateFileUpdateOptions) {
  const { id } = options;
  const updateData = buildAdmitCardTemplateFileUpdatePayload(options);

  const body = {
    jsonrpc: '2.0',
    id: 508,
    method: 'model.school.admit.card.template.write',
    params: [
      [id],
      updateData,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function clearAdmitCardTemplateFiles(
  id: number,
  opts: {
    leftLogo?: boolean;
    rightLogo?: boolean;
    sign?: boolean;
    backgroundImage?: boolean;
  }
) {
  const body = {
    jsonrpc: '2.0',
    id: 509,
    method: 'model.school.admit.card.template.write',
    params: [
      [id],
      {
        ...(opts.leftLogo ? { left_logo: false, left_logo_filename: false } : {}),
        ...(opts.rightLogo ? { right_logo: false, right_logo_filename: false } : {}),
        ...(opts.sign ? { sign: false, sign_filename: false } : {}),
        ...(opts.backgroundImage ? { background_image: false, background_image_filename: false } : {})
      },
      {}
    ]
  };
  return trytonApiCall(body);
}