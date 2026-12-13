import { trytonApiCall } from "@/lib/utils";
const API_URL =
  process.env.NEXT_PUBLIC_TRYTON_API_URL || "http://192.168.1.24:8000/jsonrpc";


export async function addIncident(
  title: string,
  point: string,
  description: string,
  is_negative: boolean
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.incident_type.create",
    params: [
      [
        {
          title,
          point,
          description,
          is_negative,
        },
      ],
      {},
    ],
  };

  console.log("[addIncident] Request body:", body);

  const data = await trytonApiCall(body);
  console.log("[addIncident] Response:", data);

  if (!data) {
    return null;
  }
  if (data.error) {
    throw new Error(data?.error?.message || "Failed to add incident");
  }
  return data.result;
}
export async function fetchIncidentsOriginal() {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.incident_type.search_read",
    params: [
      [],
      0,
      null,
      [["title", "ASC"]],
      ["id", "title", "point", "description"],
      {},
    ],
  };
  return trytonApiCall(body);
}
export async function EditIncidentDetails(
  id: any,
  title: any,
  point: any,
  description: any,
  negativeIncidentToSave: any
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.incident_type.write",
    params: [
      [id], // ID(s) of records to update
      { title, point, description },
      {},
    ],
  };
  return trytonApiCall(body);
}
export async function DeleteIncident(id: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.incident_type.delete",
    params: [[id], {}],
  };
  return trytonApiCall(body);
}
