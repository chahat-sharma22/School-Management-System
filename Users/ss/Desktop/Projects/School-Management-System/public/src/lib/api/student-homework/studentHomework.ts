import { trytonApiCall } from "@/lib/utils";

// Fetch Subjects API for selected subject group
export async function fetchSubjects() {
  const subjectGroupRaw = localStorage.getItem("studentSubjects");
  let subjectIds: number[] = [];
  if (subjectGroupRaw) {
    try {
      const subjectGroups = JSON.parse(subjectGroupRaw);
      if (Array.isArray(subjectGroups) && subjectGroups.length > 0) {
        subjectIds = subjectGroups[0].subjects || [];
      }
    } catch (e) {
      console.error("Failed to parse studentSubjects:", e);
    }
  }
  console.log("Extracted subject IDs:", subjectIds);

  const body = {
    jsonrpc: "2.0",
    id: 301,
    method: "model.school.subject.search_read",
    params: [
      [["id", "in", subjectIds]], // filter by subject IDs
      null,
      null,
      [["id", "desc"]],
      ["id", "name"],
      {}
    ]
  };
  return trytonApiCall(body);
}
