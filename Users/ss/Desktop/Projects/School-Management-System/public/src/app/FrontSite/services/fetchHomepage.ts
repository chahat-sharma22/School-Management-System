import { trytonApiCall } from "@/lib/utils";



export async function fetchStaffs() {
  const body = {
    jsonrpc: "2.0",
    id: 503,
    method: "model.school.staff.search_read",
    params: [
      [],0,null,null, 
         [
          "id",
          "first_name",
          "staff_id",
          "designation.name",
          "department.name",
          "role.name",
          "email",
          "work_experience"
        ],
      {}
    ],
  };
  return trytonApiCall(body);
}