import { trytonApiCall } from '@/lib/utils';
import http from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";
import { useTenantStore } from '@/lib/store/tenantStore';

const tenantId = useTenantStore.getState().getTenantId();

export interface AdmitCardTemplate {
  id: number;
  name: string;
  header_left_text?: string,
  header_center_text?: string,
  header_right_text?: string,
  body_text?: string,
  footer_left_text?: string,
  footer_center_text?: string,
  footer_right_text?: string,
  header_height?: number,
  footer_height?: number,
  body_height?: number,
  body_width?: number,
  show_student_photo?: boolean,
  student_photo_height?: number,
  background_upload?: string;
  background_url?: string;
  background_filename?: string;
}

export async function createStudentCertificateTemplate(data: {
  name?: string;
  header_left_text?: string,
  header_center_text?: string,
  header_right_text?: string,
  body_text?: string,
  footer_left_text?: string,
  footer_center_text?: string,
  footer_right_text?: string,
  header_height?: number,
  footer_height?: number,
  body_height?: number,
  body_width?: number,
  show_student_photo?: boolean,
  student_photo_height?: number,
  background_upload?: string;
  background_filename?: string;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 505,
    method: 'model.school.student.certificate.create_complete_template',
    params: [
      data,
      tenantId,
      localStorage.getItem("currentSessionId"),
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function updateStudentCertificateTemplate(id: number, data: object) {
  const body = {
    jsonrpc: '2.0',
    id: 507,
    method: 'model.school.student.certificate.update_complete_template',
    params: [
      id,
      data,
      tenantId,
      null,
      {}
    ]
  };
  return trytonApiCall(body);
}


export async function getStudentCertificateTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 507,
    method: 'model.school.student.certificate.get_complete_template',
    params: [
      id,
      tenantId,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentCertificatesTemplates(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.student.certificate.template.search_read',
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]], 
      [
        "id", "name", "background_url", "background_filename"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentCertificatesTemplatesForGeneration() {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.student.certificate.template.search_read',
    params: [
      [],
      0,
      null,
      [["id", "desc"]], 
      [
        "id", "name", "background_url", "background_filename"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentCertificatesCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.student.certificate.template.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function deleteStudentCertificates(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.student.certificate.template.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function previewStudentCertificate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.student.certificate.preview_template_pdf',
    params: [
      id,
      tenantId,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentForCertificates(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: "model.school.student.search_read",
    params: [
      filters,
      offset,
      limit,
       [["id", "desc"]], 
      [
        "id", "class_","section", "first_name", "admission_no", "roll_number", "category.name", "date_of_birth", "gender", "parents.father_name", "mobile_number"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStudentForCertificatesCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.student.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function generateCertificatesForStudents({
  student_ids,
  template_id
}: {
  student_ids: number[];
  template_id: number;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: 'model.school.student.certificate.generate_certificates',
    params: [
      student_ids,
      template_id,
      tenantId,
      {},
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.pdf_base64) {
    const base64Data = response.pdf_base64;
    openPdfInNewTab(base64Data);
  } else {
    console.error("PDF data not found in response:", response);
  }
  return response;
}

function openPdfInNewTab(base64: string) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: "application/pdf" });
  const blobUrl = URL.createObjectURL(blob);

  const newTab = window.open(blobUrl);

  if (newTab) {
    const printAfterDelay = () => {
      newTab.focus();
      newTab.print();
      newTab.addEventListener("afterprint", () => {
        newTab.close();
        URL.revokeObjectURL(blobUrl);
      });
    };
    setTimeout(printAfterDelay, 800);
  } else {
    alert("Please allow popups to view or print the PDF.");
  }
}


