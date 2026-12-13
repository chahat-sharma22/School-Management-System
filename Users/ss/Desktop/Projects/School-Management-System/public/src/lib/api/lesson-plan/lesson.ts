import { trytonApiCall } from "@/lib/utils";
import { getCurrentTenantId } from "@/lib/utils";

const tenantId = getCurrentTenantId();
if (!tenantId) {
  throw new Error("Tenant ID is required");
}

// Create Lesson API
export async function createLessons({
  names,
  class_,
  section,
  subject_group,
  subject,
  description
}: {
  names: string[];
  class_: number;
  section: number;
  subject_group: number;
  subject: number;
  description?: string;
}) {
  // Build one2many create commands for lesson_names with sequences 10, 20, 30, ...
  const cleanedNames = names.filter((n) => typeof n === "string" && n.trim().length > 0).map((n) => n.trim());
  if (cleanedNames.length === 0) {
    throw new Error("At least one lesson name is required");
  }

  const lessonNamesCreateCommand = [
    "create",
    cleanedNames.map((name, index) => ({ name, sequence: (index + 1) * 10 }))
  ];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.create",
    params: [
      [
        {
          name: cleanedNames[0] || "Untitled Lesson",
          class_,
          section,
          subject_group,
          subject,
          description: description ?? null,
          lesson_names: [lessonNamesCreateCommand]
        }
      ],
      {}
    ],
    id: 5
  };

  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to create lesson");
  return data?.result;
}

// Read minimal fields for basic operations
export async function fetchLessonById(lessonId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson_name.read",
    params: [[lessonId], ["id", "name", "lesson_names"], {}],
    id: 6
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch lesson");
  }
  if (Array.isArray(data)) return data[0] || null;
  if (Array.isArray(data?.result)) return data.result[0] || null;
  return data?.result || null;
}

// Read detailed fields including related fields and lesson names details for editing
export async function fetchLessonByIdDetailed(lessonId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.read",
    params: [
      [lessonId],
      [
        "id",
        "name",
        "class_",
        "section",
        "subject_group",
        "subject",
        "description",
        "active",
        "lesson_names",
        "lesson_names.id",
        "lesson_names.name",
        "lesson_names.sequence"
      ],
      {}
    ],
    id: 7
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch detailed lesson");
  }
  if (Array.isArray(data)) return data[0] || null;
  if (Array.isArray(data?.result)) return data.result[0] || null;
  return data?.result || null;
}

export async function readLesson(ids: number[]) {
  const body = {
    jsonrpc: "2.0",
    id: 401,
    method: "model.school.lesson.search_read",
    params: [
      [],
      0,
      null,
      [["id", "desc"]],
      [
        "id",
        "name",
        "class_",
        "class_.name", // Get class name
        "section",
        "section.name", // Get section name
        "subject_group",
        "subject_group.name", // Get subject group name
        "subject",
        "subject.name", // Get subject name
        "active"
        // 'topics',
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to read lesson");
  return data;
}

// Update Lesson API
export async function updateLesson({
  id,
  ...fields
}: {
  id: number;
  name?: string;
  class_?: number;
  section?: number;
  subject_group?: number;
  subject?: number;
  description?: string;
  active?: boolean;
  lesson_names?: any;
}) {
  const body = {
    jsonrpc: "2.0",
    id: 4,
    method: "model.school.lesson.write",
    params: [[id], fields, {}]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update lesson");
  return data;
}

// Delete Lesson API
export async function deleteLesson(lessonIds: number[]) {
  const body = {
    jsonrpc: "2.0",
    id: 5,
    method: "model.school.lesson.delete",
    params: [lessonIds, {}]
  };
  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete lessons");
  }
  return data;
}

// Read lesson_name records by IDs and return [{ id, name, sequence }]
export async function readLessonNamesByIds(ids: number[]) {
  if (!ids || ids.length === 0) return [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.read",
    params: [ids, ["id", "name"], {}],
    id: 408
  };
  const data = await trytonApiCall(body);
  if (Array.isArray(data)) return data;
  if (Array.isArray((data as any)?.result)) return (data as any).result;
  return [];
}

// Update a single lesson_name record by ID
export async function updateLessonName(id: number, fields: { name?: string; sequence?: number }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson_name.write",
    params: [[id], fields, {}],
    id: 8
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update lesson name");
  return data;
}

export async function ReadLessonName(id: number, fields: { name?: string; sequence?: number }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson_name.read",
    params: [[id], fields, {}],
    id: 8
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update lesson name");
  return data;
}

// Add RPC to get aggregated lesson data for a given combination (class, section, subject_group, subject)
export async function getLessonDataForCombination(
  classId: number,
  sectionId: number,
  subjectGroupId: number,
  subjectId: number
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.get_lesson_data_for_combination",
    id: 1001,
    params: [null, null, null, null,null, null, Number(tenantId), {}]
  };
  const data = await trytonApiCall(body);
  if ((data as any)?.error) throw new Error((data as any).error?.message || "Failed to fetch aggregated lesson data");
  return data;
}

// Safely delete a lesson name by its ID
export async function deleteLessonName(lessonNameId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.delete_lesson_name_safe",
    id: 3,
    params: [lessonNameId, {}]
  };
  const data = await trytonApiCall(body);
  if ((data as any)?.error) throw new Error((data as any).error?.message || "Failed to delete lesson name");
  return data;
}

// Add new lesson name to an existing combination (or create if none exists)
export async function addLessonNameToCombination(
  classId: number,
  sectionId: number,
  subjectGroupId: number,
  subjectId: number,
  payload: { name: string; sequence?: number; active?: boolean }
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.lesson.add_lesson_name_to_combination",
    id: 4,
    params: [
      classId,
      sectionId,
      subjectGroupId,
      subjectId,
      null,
      Number(tenantId),
      {
        name: payload.name,
        sequence: payload.sequence ?? null,
        active: payload.active ?? true
      },
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if ((data as any)?.error) throw new Error((data as any).error?.message || "Failed to add lesson name");
  return data;
}
