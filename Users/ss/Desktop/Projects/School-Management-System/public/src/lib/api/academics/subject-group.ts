import { trytonApiCall } from '@/lib/utils';

// Fetch all subject groups for a tenant
export async function fetchSubjectGroups(page = 1, pageSize = 10) {
  const offset = (page - 1) * pageSize;
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.subject_group.search_read',
    params: [
      [],
      offset,
      pageSize,
      [["id", "desc"]], 
      ["id", "name", "class_", "subjects", "sections",  "description"],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Keep the original function for backward compatibility
export async function fetchSubjectGroupsOriginal() {
  const body = {
    jsonrpc: '2.0',
    id: 501,
    method: 'model.school.subject_group.search_read',
    params: [
      [],
      0,
      null,
      [["id", "desc"]], 
      ["id", "name", "class_", "subjects", "sections",  "description"],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Fetch subject groups with pagination support
export async function fetchSubjectGroupsPaginated(page = 1, pageSize = 10, search?: string) {
  const offset = (page - 1) * pageSize;
  
  // Build domain filter for search
  const domain = search ? [["name", "ilike", `%${search}%`]] : [];
  
  const body = {
    jsonrpc: '2.0',
    id: 505,
    method: 'model.school.subject_group.search_read',
    params: [
      domain, // Domain filter with search
      offset,     // Offset
      pageSize,   // Limit
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name", "class_", "subjects", "sections", "description"],
      {}
    ]
  };

  const searchCountBody = {
    jsonrpc: '2.0',
    method: 'model.school.subject_group.search_count',
    id: 506,
    params: [
      domain, // Domain filter with search
      {}
    ]
  };

  try {
    const [data, countData] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(searchCountBody)
    ]);

    const subjectGroups = data || [];
    const total = countData || 0;

    return {
      data: subjectGroups,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  } catch (error) {
    console.error("Error fetching subject groups with pagination:", error);
    throw error;
  }
}

// Create a new subject group
export async function createSubjectGroup({ name, classId, subjectIds, description = '', sectionIds = [] }: { name: string; classId: number; subjectIds: number[]; description?: string; sectionIds?: number[] }) {
  const body = {
    jsonrpc: '2.0',
    id: 502,
    method: 'model.school.subject_group.create',
    params: [
      [
        {
          name,
          class_: classId,
          description,
          ...(sectionIds.length > 0 && { sections: [["add", sectionIds]] }),
          ...(subjectIds.length > 0 && { subjects: [["add", subjectIds]] }),
        }
      ],
      {}
    ]
  };
  return trytonApiCall(body);
}

// Update an existing subject group
export async function updateSubjectGroup(
  id: number,
  {
    name,
    classId,
    subjectIds,
    description = '',
    sectionIds = [],
    originalSubjectIds = [],
    originalSectionIds = []
  }: {
    name: string;
    classId: number;
    subjectIds: number[];
    description?: string;
    sectionIds?: number[];
    originalSubjectIds?: number[];
    originalSectionIds?: number[];
  }
) {
  const basicUpdateBody = {
    jsonrpc: '2.0',
    id: 503,
    method: 'model.school.subject_group.write',
    params: [
      [id],
      {
        name,
        class_: classId,
        description,
      },
      {}
    ]
  };

  await trytonApiCall(basicUpdateBody);

  // Calculate subjects to add and remove
  const removedSubjects = originalSubjectIds.filter(id => !subjectIds.includes(id));
  const addedSubjects = subjectIds.filter(id => !originalSubjectIds.includes(id));

  // Calculate sections to add and remove
  const removedSections = originalSectionIds.filter(id => !sectionIds.includes(id));
  const addedSections = sectionIds.filter(id => !originalSectionIds.includes(id));

  const relationshipUpdateBody = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.subject_group.write',
    params: [
      [id],
      {
        sections: [
          ...(removedSections.length ? [["remove", removedSections]] : []),
          ...(addedSections.length ? [["add", addedSections]] : [])
        ],
        subjects: [
          ...(removedSubjects.length ? [["remove", removedSubjects]] : []),
          ...(addedSubjects.length ? [["add", addedSubjects]] : [])
        ],
      },
      {}
    ]
  };

  const relationshipResult = await trytonApiCall(relationshipUpdateBody);
  return relationshipResult;
}

// Delete a subject group
export async function deleteSubjectGroup(id: number) {
  const body = {
    jsonrpc: '2.0',
    id: 504,
    method: 'model.school.subject_group.delete',
    params: [
      [id],
      {}
    ]
  };
  return trytonApiCall(body);
}