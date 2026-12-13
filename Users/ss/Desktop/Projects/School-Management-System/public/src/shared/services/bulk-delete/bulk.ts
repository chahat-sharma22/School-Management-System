import { trytonApiCall } from "@/lib/utils";

// ✅ Delete a single student
export const deleteStudent = async (studentId: number) => {
  const result = await trytonApiCall({
    id: 305,
    method: "model.school.student.delete",
    params: [[studentId], {}],
    jsonrpc: "2.0",
  });
  return result;
};

// ✅ Delete multiple students (bulk)
export const deleteStudents = async (studentIds: number[]) => {
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error("No student IDs provided for deletion");
  }

  const result = await trytonApiCall({
    id: 306,
    method: "model.school.student.delete",
    params: [studentIds, {}],
    jsonrpc: "2.0",
  });

  return result;
};

// ✅ Delete ALL students (dynamic, not hardcoded)
export const deleteAllStudents = async () => {
  // 1️⃣ First, get all student IDs
  const searchResult = await trytonApiCall({
    id: 307,
    method: "model.school.student.search",
    params: [[], 0, 0, null], // [] = no domain → fetch all
    jsonrpc: "2.0",
  });

  const allStudentIds = Array.isArray(searchResult?.result)
    ? searchResult.result
    : [];

  if (allStudentIds.length === 0) {
    return { message: "No students to delete" };
  }

  // 2️⃣ Then, delete them
  const deleteResult = await trytonApiCall({
    id: 308,
    method: "model.school.student.delete",
    params: [allStudentIds, {}],
    jsonrpc: "2.0",
  });

  return deleteResult;
};
