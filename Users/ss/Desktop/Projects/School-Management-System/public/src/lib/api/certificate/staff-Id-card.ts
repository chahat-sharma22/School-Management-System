import { trytonApiCall } from '@/lib/utils';
import http from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";
import { useTenantStore } from '@/lib/store/tenantStore';

const tenantId = useTenantStore.getState().getTenantId();

export interface StaffIDCardTemplate {
  id: number;
  name: string;
  school_name?: string,
  school_address?: string,
  header_color?: string,
  background_upload?: string;
  background_url?: string;
  background_filename?: string;
  logo_upload?: string;
  logo_url?: string;
  logo_filename?: string;
  signature_upload?: string;
  signature_url?: string;
  signature_filename?: string;
  design_type?: string;
  show_staff_name?: boolean;
  show_staff_id?: boolean;
  show_designation?: boolean;
  show_father_name?: boolean;
  show_mother_name?: boolean;
  show_department?: boolean;
  show_phone?: boolean;
  show_date_of_birth?: boolean;
  show_date_of_joining?: boolean;
  show_current_address?: boolean;
  show_barcode_qr?: boolean
}

export async function createStaffIDCardTemplate(data: {
    name: string;
    school_name?: string;
    school_address?: string;
    header_color?: string;
    background_upload?: string;
    background_filename?: string;
    logo_upload?: string;
    logo_filename?: string;
    signature_upload?: string;
    signature_filename?: string;
    design_type?: string;
    show_staff_name?: boolean;
    show_staff_id?: boolean;
    show_designation?: boolean;
    show_father_name?: boolean;
    show_mother_name?: boolean;
    show_department?: boolean;
    show_phone?: boolean;
    show_date_of_birth?: boolean;
    show_date_of_joining?: boolean;
    show_current_address?: boolean;
    show_barcode_qr?: boolean;
  }) {

      const {
      show_staff_name,
      show_staff_id,
      show_designation,
      show_father_name,
      show_mother_name,
      show_department,
      show_phone,
      show_date_of_birth,
      show_date_of_joining,
      show_current_address,
      show_barcode_qr,
      ...rest
    } = data;
  
    const config = {
      show_staff_name,
      show_staff_id,
      show_designation,
      show_father_name,
      show_mother_name,
      show_department,
      show_phone,
      show_date_of_birth,
      show_date_of_joining,
      show_current_address,
      show_barcode_qr,
    };
  
    const body = {
      jsonrpc: "2.0",
      id: 505,
      method: "model.school.staff.idcard.create_complete_template",
      params: [
        {
          ...rest, 
          config,  
        },
        tenantId,
        localStorage.getItem("currentSessionId"),
      ],
    };
  
    return trytonApiCall(body);
}
  

export async function updateStaffIdCardTemplate(id: number, data: Record<string, any>) {
    const {
      show_staff_name,
      show_staff_id,
      show_designation,
      show_father_name,
      show_mother_name,
      show_department,
      show_phone,
      show_date_of_birth,
      show_date_of_joining,
      show_current_address,
      show_barcode_qr,
      ...rest
    } = data;
  
    const config = {
      show_staff_name,
      show_staff_id,
      show_designation,
      show_father_name,
      show_mother_name,
      show_department,
      show_phone,
      show_date_of_birth,
      show_date_of_joining,
      show_current_address,
      show_barcode_qr,
    };

    Object.keys(config).forEach(
      (key) => config[key as keyof typeof config] === undefined && delete config[key as keyof typeof config]
    );
  const ids = id;
    const body = {
      jsonrpc: "2.0",
      id: 507,
      method: "model.school.staff.idcard.update_complete_template",
      params: [
        ids,
        rest,
        config,
        tenantId,
        null,
        {}
      ],
    };
  
    return trytonApiCall(body);
}
  
export async function getStaffIdCardTemplate(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 507,
    method: 'model.school.staff.idcard.get_complete_template',
    params: [
      id,
      tenantId,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStaffIDCardTemplates(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.staff.idcard.template.search_read',
    params: [
      filters,
      offset,
      limit,
      [["id", "desc"]], 
      [
        "id", "name", "background_url", "background_filename", "design_type"
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStaffIDCardsCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.staff.idcard.template.search_count',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function deleteStaffIDCards(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.staff.idcard.template.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function previewStaffIdCard(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.staff.idcard.preview_template_pdf',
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

export async function generateIdCardsForStaff({
  staff_ids,
  template_id
}: {
  staff_ids: number[];
  template_id: number;
}) {
  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: 'model.school.staff.idcard.generate_idcards',
    params: [
      staff_ids,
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

export async function fetchStaffIDCardTemplatesForGenerations() {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.staff.idcard.template.search_read',
      params: [
        [],
        0,
        null,
        [["id", "desc"]], 
        [
          "id", "name", "background_url", "background_filename", "design_type"
        ],
        {}
      ]
    };
    return trytonApiCall(body);
}

export async function fetchStaffForIdCards(
  offset = 0,
  limit = 20,
  filters: any[] = []
) {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: "model.school.staff.search_read",
    params: [
      filters,
      offset,
      limit,
       [["id", "desc"]], 
       [
        "id",
        "first_name",
        "staff_id",
        "designation.name",
        "department.name",
        "father_name",
        "mother_name",
        "date_of_birth",
        "date_of_joining",
        "phone"
    ],
      {}
    ]
  };
  return trytonApiCall(body);
}

export async function fetchStaffForIdCardsCount(filters: any[] = []) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.staff.search_read',
    params: [
      filters,
      {}
    ]
  };
  return trytonApiCall(body);
}

