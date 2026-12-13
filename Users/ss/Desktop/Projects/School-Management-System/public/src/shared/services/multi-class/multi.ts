
import { trytonApiCall } from "@/lib/utils";

/**
 * Create a new student-class-section record in Tryton.
 * 
 * @param studentId - ID of the student
 * @param classId - ID of the class
 * @param sectionId - ID of the section
 * @returns Promise<any> - Tryton API response
 */
export async function createStudentClass(
  studentId: number,
  classId: number,
  sectionId: number
) {
  try {
    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student-class-section.create",
      id: 1,
      params: [
        [
          {
            student: studentId,
            class_: classId,
            section: sectionId,
          },
        ],
        {},
      ],
    };

    const response = await trytonApiCall(payload);

    if (!response || response.error) {
      console.error("❌ Tryton API error:", response?.error);
      throw new Error(response?.error?.message || "Failed to create record");
    }

    console.log("✅ Student-Class-Section created:", response?.result);
    return response?.result;
  } catch (error: any) {
    console.error("Error creating student-class-section:", error);
    throw error;
  }
}

export async function deleteStudentClassSection(ids: number[]) {
  if (!ids || ids.length === 0) {
    throw new Error("At least one class-section ID is required for deletion");
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.student-class-section.delete",
    id: 1,
    params: [ids, {}],
  };

  try {
    const response = await trytonApiCall(body);

    // ✅ Optional: check Tryton-style error
    if (response?.error) {
      throw new Error(response.error.message || "Failed to delete record");
    }

    return response?.result ?? null;
  } catch (error: any) {
    console.error("❌ Error deleting student-class-section:", error);
    throw new Error(error.message || "Delete request failed");
  }
}

export async function listStudentsByClassSection({
  classId,
  sectionId,
  page = 1,
  size = 20,
}: {
  classId?: number;
  sectionId?: number;
  page?: number;
  size?: number;
}) {
  try {
    const offset = (page - 1) * size;

    // 🔹 Simplified domain filter
    const domain: any[] = [];
    if (classId) domain.push(["class_", "=", classId]);
    if (sectionId) domain.push(["section", "=", sectionId]);

    const payload = {
      jsonrpc: "2.0",
      method: "model.school.student-class-section.search_read",
      id: 1,
      params: [
        domain,
        offset,
        size || null,
        null,
        [
          "student",
          "student.first_name",
          "student.last_name",
          "student.class_sections.class_",
          "student.class_sections.class_.name",
          "student.class_sections.section",
          "student.class_sections.section.name",
          "class_",
          "class_.name",
          "section",
          "section.name",
          "academic_year",
          "academic_year.session",
          "is_active",
          "start_date",
          "end_date",
        ],
        {}, // new API format expects an empty dict at the end
      ],
    };

    const response = await trytonApiCall(payload);

    if (!response || response.error) {
      console.error("❌ Tryton API error:", response?.error);
      throw new Error(response?.error?.message || "Failed to fetch student class-section data");
    }

    return response || [];
  } catch (error: any) {
    console.error("Error fetching student class-section data:", error);
    throw error;
  }
}





