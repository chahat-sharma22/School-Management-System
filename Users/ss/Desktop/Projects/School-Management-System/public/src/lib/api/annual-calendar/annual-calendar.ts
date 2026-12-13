import { trytonApiCall } from '@/lib/utils';

export interface AnnualCalendarEntry {
  id: number;
  type: number; // holiday type id
  type_name?: string;
  from_date: string | any;
  to_date: string | any;
  description: string;
  date_range?: string;
  duration_days?: number;
  is_current?: boolean;
  is_upcoming?: boolean;
  front_site?: boolean;
  active: boolean;
  [key: string]: unknown;
}

export interface CreateAnnualCalendarPayload {
  type: number;
  from_date: string;
  to_date: string;
  description: string;
  front_site?: boolean;
  active?: boolean;
}

export interface UpdateAnnualCalendarPayload {
  type?: number;
  from_date?: string;
  to_date?: string;
  description?: string;
  front_site?: boolean;
  active?: boolean;
}

// Create a single annual calendar entry
export async function createAnnualCalendar(data: CreateAnnualCalendarPayload): Promise<AnnualCalendarEntry> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.create',
    id: 2,
    params: [
      [data],
      {}
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to create annual calendar entry');
  return response?.result;
}

// Create multiple annual calendar entries
export async function createMultipleAnnualCalendars(data: CreateAnnualCalendarPayload[]): Promise<AnnualCalendarEntry[]> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.create',
    id: 1,
    params: [
      data,
      {}
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to create annual calendar entries');
  return response?.result;
}

// Fetch all annual calendar entries (active only)
export async function fetchAnnualCalendars(): Promise<AnnualCalendarEntry[]> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.search_read',
    id: 3,
    params: [
      [["active", "=", true],["tenant", "=", Number(localStorage.getItem("tenantIDs"))]],
      0,
      null,
      null,
      [
        "id", "type.name", "type_name", "from_date", "to_date",
        "description", "date_range", "duration_days",
        "is_current", "is_upcoming", "active", "front_site"
      ],
      {}
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to fetch annual calendar entries');
  return response || [];
}

// Update an annual calendar entry
export async function updateAnnualCalendar(id: number, data: UpdateAnnualCalendarPayload): Promise<boolean> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.write',
    id: 4,
    params: [
      [id],
      data,
      {}
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to update annual calendar entry');
  return true;
}

// Disable (soft delete) an annual calendar entry
export async function disableAnnualCalendar(id: number): Promise<boolean> {
  return updateAnnualCalendar(id, { active: false });
}

// Delete (hard delete) an annual calendar entry
export async function deleteAnnualCalendar(id: number): Promise<boolean> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.delete',
    id: 6,
    params: [
      [id],
      {}
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to delete annual calendar entry');
  return true;
}

// Get annual calendar entry by ID (step 2)
export async function getAnnualCalendarById(id: number): Promise<AnnualCalendarEntry> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.read',
    id: 5003,
    params: [
      [id],
      ["id", "description", "from_date", "to_date", "type.name", "created_by.name", "created_date"],
      { _check_access: false }
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to fetch annual calendar entry');
  return response?.result?.[0] || response?.result || response;
}

// Get all annual calendar IDs (step 1)
export async function getAnnualCalendarIds(): Promise<number[]> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.search',
    id: 5002,
    params: [
      [["active", "=", true]],
      0,
      null,
      [["from_date", "DESC"], ["id", "DESC"]],
      { _check_access: false }
    ],
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to fetch annual calendar IDs');
  return response?.result || [];
}

export async function fetchAnnualCalendarsPaginated(
  page: number = 1,
  pageSize: number = 10,
  typeFilter?: string,
  search?: string
): Promise<{
  data: AnnualCalendarEntry[];
  total: number;
  totalPages: number;
  currentPage: number;
}> {
  const offset = (page - 1) * pageSize;
  const domain: any[] = [["active", "=", true]];
  if (typeFilter && typeFilter !== "All") {
    domain.push(["type", "=", Number(typeFilter)]);
  }
  if (search && search.trim()) {
    domain.push(["description", "ilike", `%${search}%`]);
  }
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.search_read',
    id: 1001,
    params: [
      domain,
      offset,
      pageSize,
      [["from_date", "DESC"], ["id", "DESC"]],
      [
        "id", "type", "type_name", "from_date", "to_date",
        "description", "date_range", "duration_days",
        "is_current", "is_upcoming", "active", "front_site"
      ],
      {}
    ],
  };
  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.annual.calendar.search_count',
    id: 1002,
    params: [domain, {}],
  };
  try {
    const [response, countResponse] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(countBody)
    ]);
    if (response?.error) throw new Error(response.error.message || 'Failed to fetch annual calendar entries');
    const data = response || [];
    const total = countResponse || 0;
    const totalPages = Math.ceil(total / pageSize);
    return {
      data,
      total,
      totalPages,
      currentPage: page
    };
  } catch (error) {
    console.error('Error fetching annual calendar entries:', error);
    throw error;
  }
}
