import { trytonApiCall } from "@/lib/utils";
const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


export async function fetchStudentsIncidents({
  classId,
  sectionId,
  keyword,
}: {
  classId?: number;
  sectionId?: number;
  keyword?: string;
}) {
  const domain: any[] = [];
  if (classId) domain.push(["class_sections.class_", "=", classId]);
  if (sectionId) domain.push(["class_sections.section", "=", sectionId]);
  if (keyword) {
    domain.push([
      "OR",
      ["first_name", "ilike", keyword],
      ["last_name", "ilike", keyword],
      ["admission_no", "ilike", keyword],
      ["roll_number", "ilike", keyword],
      ["national_id_number", "ilike", keyword],
      ["local_id_number", "ilike", keyword],
    ]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    params: [
      domain,
      0,
      null,
      null,
      [
        "id",
        "admission_no",
        "first_name",

        "class_",

        "gender",

        "mobile_number",

        "total_points",
      ],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  // Fetch total count using correct model
  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.student.search_count",
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}
