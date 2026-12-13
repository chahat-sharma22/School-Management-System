import { trytonApiCall } from '@/lib/utils';


export interface SyllabusStatusParams {
  classId: number;
  sectionId: number;
  subjectGroupId?: number | null;
  offset?: number;
  limit?: number;
  tenant?: number| null;
}

export async function fetchSyllabusStatusReport({
  classId,
  sectionId,
  subjectGroupId = null,
  offset = 0,
  limit = 30,
  tenant = Number(localStorage.getItem('tenantIDs')),
}: SyllabusStatusParams) {
  const requestBody = {
    method: 'model.school.lesson_plan.reports.get_syllabus_status_report',
    params: [tenant,classId, sectionId, subjectGroupId, offset, limit, 0, {}],
    id: 1,
  };

  const result = await trytonApiCall(requestBody);

  if (!result?.success) {
    throw new Error(result?.message || 'Failed to fetch syllabus status report');
  }

  return result?.data || [];
}
