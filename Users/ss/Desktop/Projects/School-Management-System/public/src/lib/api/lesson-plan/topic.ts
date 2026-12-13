import { trytonApiCall } from "@/lib/utils";

import { getCurrentTenantId } from "@/lib/utils";

const tenantId = getCurrentTenantId();
if (!tenantId) {
  throw new Error("Tenant ID is required");
}

// Create Topic API
export async function createTopic({
  class_,
  section,
  subject_group,
  subject,
  lesson_name, // This is now the lesson_names.id (e.g., 125, 144)
  description,
  completion_date,
  status = "incomplete",
  names,
}: {
  class_: number;
  section: number;
  subject_group: number;
  subject: number;
  lesson_name: number; // Represents lesson_names.id
  description?: string;
  completion_date?: string | null;
  status?: "incomplete" | "completed";
  names: string[];
}) {
  const cleanedNames = (names || [])
    .filter((n) => typeof n === "string" && n.trim().length > 0)
    .map((n) => n.trim());
  if (cleanedNames.length === 0) {
    throw new Error("At least one topic name is required");
  }

  const topicNamesCreateCommand: any = [
    "create",
    cleanedNames.map((name, index) => ({
      name,
      sequence: (index + 1) * 10,
      active: true,
    })),
  ];

  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.create",
    params: [
      [
        {
          class_,
          section,
          subject_group,
          subject,
          lesson_name, // Pass lesson_names.id (e.g., 125, 144)
          description: description ?? null,
          completion_date: completion_date ?? null,
          status,
          topic_names: [topicNamesCreateCommand],
        },
      ],
      {},
    ],
    id: 1001,
  };

  const data = await trytonApiCall(body);
  if (data?.error)
    throw new Error(data.error.message || "Failed to create topic");
  return data?.result;
}

// Read Topics API - Get all topics with basic fields
export async function readTopics() {
  const body = {
    method: "model.school.topic.search_read",
    params: [
      [],
      0,
      null,
      null,
      [
        "id",
        "name",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "lesson",
        "lesson.name",
        "status",
        "completion_date",
        "active",
        "description",
      ],
      {},
    ],
    id: 1,
    jsonrpc: "2.0",
  };

  const data = await trytonApiCall(body);
  if (data?.error)
    throw new Error(data.error.message || "Failed to read topics");
  return data;
}

// Get Topic Data for Class, Section, Subject Group, Subject, Lesson combination
export async function getTopicDataForCombination(
  classId?: number,
  sectionId?: number,
  subjectGroupId?: number,
  subjectId?: number
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.get_topic_data_for_combination",
    id: 2001,
    params: [
      classId || null,
      sectionId || null, 
      subjectGroupId || null,
      subjectId || null,
      null,
      null,
      null,
      Number(tenantId),
      {}
    ],
  };

  const data = await trytonApiCall(body);
  if ((data as any)?.error) {
    throw new Error((data as any).error?.message || 'Failed to fetch aggregated lesson data');
  }
  return data;
}
// Read Topic by ID with detailed fields
export async function fetchTopicById(topicId: number) {
  const body = {
    id: 501,
    method: "model.school.topic.read",
    params: [
      [topicId],
      [
        "id",
        "name",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "lesson",
        "lesson.name",
        "description",
        "tenant",
        "active",
        "completion_date",
        "status",
      ],
      {},
    ],
    jsonrpc: "2.0",
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch topic");
  }
  if (Array.isArray(data)) return data[0] || null;
  if (Array.isArray(data?.result)) return data.result[0] || null;
  return data?.result || null;
}

// Update Topic API
export async function updateTopic({
  id,
  ...fields
}: {
  id: number;
  name?: string;
  class_?: number;
  section?: number;
  subject_group?: number;
  subject?: number;
  lesson_name?: number; // Changed from lesson to lesson_name
  description?: string;
  completion_date?: string | null;
  status?: "incomplete" | "completed";
  active?: boolean;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.write",
    params: [[id], fields, {}],
    id: 103,
  };
  const data = await trytonApiCall(body);
  if (data?.error)
    throw new Error(data.error.message || "Failed to update topic");
  return data;
}

// Delete Topic API
export async function deleteTopic(topicIds: number[]) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.delete",
    params: [topicIds, {}],
    id: 105,
  };
  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete topic(s)");
  }
  return data;
}

// Delete Topic Name Safely API
export async function deleteTopicName(topicNameId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.delete_topic_name_safe",
    id: 6,
    params: [topicNameId, {}]
  };
  
  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to delete topic name safely");
  }
  return data?.result;
}

// Add Topic Name to Combination API
export async function addTopicNameToCombination({
  classId,
  sectionId,
  subjectGroupId,
  subjectId,
  lessonNameId, // This API uses lessonNameId
  topicNameData,
}: {
  classId: number;
  sectionId: number;
  subjectGroupId: number;
  subjectId: number;
  lessonNameId: number; // This should be lessonNameId, not lessonId
  topicNameData: {
    name: string;
    sequence: number;
    active: boolean;
  };
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.add_topic_name_to_combination",
    id: 6,
    params: [
      classId,
      sectionId,
      subjectGroupId,
      subjectId,
      lessonNameId, // Using lessonNameId here (this was the issue)
      topicNameData,
      Number(tenantId),
      {}
    ]
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to add topic name to combination");
  }
  return data?.result;
}

// Search Topics by specific criteria
export async function searchTopics(criteria: any[] = []) {
  const body = {
    method: "model.school.topic.search_read",
    params: [
      criteria,
      0,
      null,
      null,
      [
        "id",
        "name",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "lesson",
        "lesson.name",
        "status",
        "completion_date",
        "active",
        "description",
      ],
      {},
    ],
    id: 2,
    jsonrpc: "2.0",
  };

  const data = await trytonApiCall(body);
  if (data?.error)
    throw new Error(data.error.message || "Failed to search topics");
  return data;
}

// Get Topics by Lesson ID
export async function getTopicsByLesson(lessonId: number) {
  return searchTopics([["lesson", "=", lessonId]]);
}

// Get Topics by Class and Section
export async function getTopicsByClassSection(
  classId: number,
  sectionId: number
) {
  return searchTopics([
    ["class_", "=", classId],
    ["section", "=", sectionId],
  ]);
}

// Update Topic Combination API
export async function updateTopicCombination({
  classId,
  sectionId,
  subjectGroupId,
  subjectId,
  lessonNameId, // Changed from lessonId to lessonNameId
  updates,
}: {
  classId: number;
  sectionId: number;
  subjectGroupId: number;
  subjectId: number;
  lessonNameId: number; // Changed from lessonId to lessonNameId
  updates: {
    description?: string;
    status?: "incomplete" | "completed";
    topic_names?: any[]; // [["create", { name, sequence, active }], ...]
  };
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.topic.update_topic_combination",
    id: 2,
    params: [
      classId,
      sectionId,
      subjectGroupId,
      subjectId,
      lessonNameId, // Using lessonNameId instead of lessonId
      updates,
      {},
    ],
  };

  const data = await trytonApiCall(body);
  if (data?.error) {
    throw new Error(data.error.message || "Failed to update topic combination");
  }
  return data?.result;
}

// Get Topics by Subject
export async function getTopicsBySubject(subjectId: number) {
  return searchTopics([["subject", "=", subjectId]]);
}

// Get Topics by Status
export async function getTopicsByStatus(status: "incomplete" | "completed") {
  return searchTopics([["status", "=", status]]);
}