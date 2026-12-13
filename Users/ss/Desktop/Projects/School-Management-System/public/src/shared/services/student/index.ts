import { batchRequest, http } from "@/shared/services/http";
import type { ExtendedResponse } from "@/shared/services/http";
import type { TransportFeesMasterData } from "../transport";
import { asArray } from "@/shared/lib/utils/helper";
import type { ExamStudent } from "../examination";
import { injectTenantInFilters } from "../examination";

// ===== Search Filter Type =====
type searchFilter = {
  filter?: any[];
  options?: {
    offset?: number;
    limit?: number | null;
    sort?: any[] | null;
    fields?: any[];
    hideTotal?: boolean;
  };
};

// ===== Search Response Type =====
type searchResponse<T> = Promise<ExtendedResponse<{ data: T[]; total: number }>>;

// ====================================================================================================================
// ===== Academic Year =====
export interface AcademicYearData {
  id?: number;
  name?: string;
  description?: string;
}

// ====================================================================================================================
// ===== Class =====
export interface Class {
  id?: number;
  name?: string;
  code?: string;
  description?: string;
  sectionsData?: Section[];
}

// ===== Section =====
export interface Section {
  id?: number;
  name?: string;
  description?: string;
}

// ===== Read Classes =====
export async function readClasses({ filter = [], options = {} }: searchFilter): searchResponse<Class> {
  const { offset = 0, limit = 10, sort = [["create_date", "asc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 } = {}] = await batchRequest([
    {
      method: "model.school.class.search_read",
      params: [tenantInjectFilters, offset, limit, sort, fields || ["id", "name", "code", "description", "sections.name"], {}]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.academic.year.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: asArray<Class>(data).map((item: any, index: number) => ({
        serialNo: offset + index + 1,
        sectionsData: item?.["sections."] || [],
        ...item
      }))
    }
  };
}

// ====================================================================================================================
// ===== Student =====
export interface StudentData {
  id?: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  admission_no?: string;
  class_?: string;
  "class_."?: Class;
  section?: 5;
  "section."?: Section;
  father_name?: string;
  pickup_point?: string;
  mobile_number?: string;
  monthly_transport_fee?: number;
  roll_number?: string;
  pickup_time?: string;
  distance?: number;
  transport_fees_master?: number[];
  "transport_fees_master."?: TransportFeesMasterData[];
  current_academic_year?: number;
  "current_academic_year."?: AcademicYearData;
  exam_student?: number[];
  "exam_student."?: ExamStudent[];
}

export async function readStudents({ filter = [], options = {} }: searchFilter): searchResponse<StudentData> {
  const { offset = 0, limit = 10, sort = [["create_date", "desc"]], fields } = options || {};
  const tenantInjectFilters = injectTenantInFilters(filter);
  const [{ data: data, ...rest }, { data: total = 0 }] = await batchRequest([
    {
      method: "model.school.student.search_read",
      params: [
        tenantInjectFilters,
        offset,
        limit,
        sort,
        fields || [
          "id",
          "admission_no",
          "roll_number",
          "class_.name",
          "section.name",
          "first_name",
          "last_name",
          "current_academic_year",
          "gender",
          "date_of_birth",
          "category",
          "religion",
          "caste",
          "mobile_number",
          "email",
          "admission_date",
          "student_photo_filename",
          "student_photo_url",
          "blood_group",
          "house",
          "height",
          "weight",
          "measurement_date",
          "tenant",
          "has_library_card",
          "library_card_number",
          "library_member_id",
          "total_points",
          "student_incidents",
          "history_records",
          "is_alumni",
          "alumni_year",
          "pickup_point",
          "route_list",
          "fees_month",
          "hostel",
          "room",
          "parents",
          "parents.father_name",
          "parents.father_phone",
          "parents.father_occupation",
          "parents.mother_name",
          "parents.mother_phone",
          "parents.mother_occupation",
          "parents.guardian_name",
          "parents.guardian_relation",
          "parents.guardian_email",
          "parents.guardian_phone",
          "parents.guardian_occupation",
          "parents.guardian_address",
          "current_address",
          "permanent_address",
          "guardian_address_is_current",
          "permanent_address_is_current",
          "bank_account_number",
          "bank_name",
          "ifsc_code",
          "national_id_number",
          "local_id_number",
          "rte",
          "previous_school_details",
          "note",
          "transport_vehicle",
          "monthly_transport_fee",
          "transport_fees_master",
          "documents",
          "resume_entries",
          "siblings",
          "status",
          "class_sections",
          "fees_detail",
          "fees_discount_detail",
          "exam_student",
          "qr_code_url",
          "bar_code_url",
          "total_present",
          "total_late",
          "total_absent",
          "total_half_day",
          "total_holiday"
        ],
        {}
      ]
    },
    ...(!options?.hideTotal
      ? [
          {
            method: "model.school.student.search_count",
            params: [tenantInjectFilters, {}]
          }
        ]
      : [])
  ]);

  return {
    ...rest,
    data: {
      total,
      data: asArray<StudentData>(data).map((student: any) => ({
        ...student,
        name: `${student?.first_name} ${student?.last_name}`,
        class_section: `${student?.["class_."]?.name} (${student?.["section."]?.name})`,
        monthly_transport_fee: student.monthly_transport_fee?.decimal
      }))
    }
  };
}

export type TransportFeesCommand = ["remove" | "add", number[]];
type UpdateStudentPayload = Omit<Partial<StudentData>, "transport_fees_master"> & {
  vehicles?: any;
  transport_fees_master?: TransportFeesCommand[];
};

export async function updateStudent(payload: UpdateStudentPayload): Promise<ExtendedResponse<{ data: StudentData }>> {
  const { data } = await http.post("/", {
    method: "model.school.student.write",
    params: [[payload.id], payload, {}]
  });
  return data;
}