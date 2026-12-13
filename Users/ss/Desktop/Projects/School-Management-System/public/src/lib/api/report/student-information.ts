import { trytonApiCall } from "@/lib/utils";

export const getGuardianReport = async (selectClass: number, selectSection: number, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_guardian_report",
        "params": [selectClass, selectSection, offset, limit, getTenantId(), searchText, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getStudentProfileReport = async (selectClass: number, selectSection: number, admissionDate: string, fromDate: string, toDate: string, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_student_profile_report",
        "params": [selectClass, selectSection, admissionDate, offset, limit, getTenantId(), searchText, fromDate, toDate, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getAdmissionReport = async (selectType: string, fromDate: string, toDate: string, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_admission_report",
        "params": [selectType, offset, limit, getTenantId(), searchText, fromDate, toDate, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getClassSubjectReport = async (selectClass: number, selectSection: number, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_class_subject_report",
        "params": [selectClass, selectSection, offset, limit, getTenantId(), searchText, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getSiblingReport = async (selectClass: number, selectSection: number, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_sibling_report",
        "params": [selectClass, selectSection, offset, limit, getTenantId(), searchText, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getStudentGenderRatioReport = async ( searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_student_gender_ratio_report",
        "params": [offset, limit, getTenantId(), searchText, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getClassSectionReport = async ( searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_class_section_report",
        "params": [getTenantId(), searchText, offset, limit,  {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getStudentTeacherRatioReport = async ( searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_student_teacher_ratio_report",
        "params": [null, null,offset, limit, getTenantId(), searchText, {}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}

export const getStudentHistoryReport = async (selectClass: number, selectAdmissionYear: number, searchText: string, offset: number = 0, limit: number = 10) => {
    const body = {
        "method": "model.school.student.reports.get_student_history_report",
        "params": [selectClass, selectAdmissionYear, offset, limit, getTenantId(), searchText,{}],
        "id": 1
    }
    const response = await trytonApiCall(body);
    return response;
}



export const getStudentReport = async (
  selectClass: number,
  selectSection: number,
  selectCategory: number,
  selectGender: number,
  selectRTE: number,
  searchText: string,
  offset: number = 0,
  limit: number = 10
) => {
  const body = {
    method: "model.school.student.reports.get_student_report",
    params: [
      selectClass,
      selectSection,
      selectCategory,
      selectGender,
      selectRTE,
      offset,
      limit,
      getTenantId(),
      searchText,
      {},
    ],
    id: 1,
  };

  const response = await trytonApiCall(body);
  return response;
};

const getTenantId = (): number => {
    const tenantId = Number(localStorage.getItem('tenantIDs')) ?? null;
    return tenantId;
}

export const getStudentClassSectionReport = async (
  selectClass: number,
  selectSection: number,
  searchText: string,
  offset: number = 0,
  limit: number = 10
) => {
  try {
    // 🔹 Base filters
    const domain: any[] = [
      ["class_sections.class_", "=", selectClass],
      ["class_sections.section", "=", selectSection],
    ];

    // 🔹 Add search filters (like OR condition)
    if (searchText && searchText.trim() !== "") {
      const searchDomain = [
        "OR",
        ["first_name", "ilike", `%${searchText}%`],
        ["last_name", "ilike", `%${searchText}%`],
        ["admission_no", "ilike", `%${searchText}%`],
        ["mobile_number", "ilike", `%${searchText}%`],
        // ["gender", "ilike", `%${searchText}%`],
        // ["category.name", "ilike", `%${searchText}%`],
        ["parents.father_name", "ilike", `%${searchText}%`],
      ];
      domain.push(searchDomain);
    }

    // 🔹 Build Tryton RPC body
    const body = {
      jsonrpc: "2.0",
      method: "model.school.student.search_read",
      params: [
        domain, // filters
        offset, // offset
        limit, // limit
        null, // order
        [
          "id",
          "admission_no",
          "first_name",
          "last_name",
          "class_.name",
          "section.name",
          "gender",
          "date_of_birth",
          "category.name",
          "mobile_number",
          "parents.father_name",
        ],
        {},
      ],
    };

    // 🔹 API call
    const response = await trytonApiCall(body);
    return response;
  } catch (error) {
    console.error("Error fetching student class-section report:", error);
    return [];
  }
};
