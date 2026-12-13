import { trytonApiCall } from '@/lib/utils';

export interface HolidayType {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface CreateHolidayTypePayload {
  name: string;
}

export interface UpdateHolidayTypePayload {
  name: string;
}

// Create a single holiday type
export async function createHolidayType(data: CreateHolidayTypePayload): Promise<HolidayType> {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.holiday.type.create',
    id: 1,
    params: [
      [data],
      {}
    ],
  };
  
  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || 'Failed to create holiday type');
  }
  return response?.result;
}

// Fetch holiday types with pagination and search
export async function fetchHolidayTypesPaginated(
  page: number = 1,
  pageSize: number = 10,
  search: string = ""
): Promise<{
  data: HolidayType[];
  total: number;
  totalPages: number;
  currentPage: number;
}> {
  const offset = (page - 1) * pageSize;
  const domain: any[] = [];
  
  // Add search filter if provided
  if (search.trim()) {
    domain.push(["name", "ilike", `%${search}%`]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.holiday.type.search_read",
    params: [
      domain,
      offset,
      pageSize,
      [["id", "desc"]], // Order by ID descending (newest first)
      ["id", "name"],
      {}
    ],
    id: 2
  };

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.holiday.type.search_count",
    params: [domain, {}],
    id: 3
  };

  try {
    const [response, countResponse] = await Promise.all([
      trytonApiCall(body),
      trytonApiCall(countBody)
    ]);

    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch holiday types');
    }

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
    console.error('Error fetching holiday types:', error);
    throw error;
  }
}

// Fetch all holiday types (for dropdowns, etc.)
export async function fetchAllHolidayTypes(): Promise<HolidayType[]> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.holiday.type.search_read",
    params: [
      [],
      0,
      null,
      [["id", "asc"]],
      ["id", "name"],
      {}
    ],
    id: 100
  };
  const response = await trytonApiCall(body);
  if (response?.error) throw new Error(response.error.message || 'Failed to fetch holiday types');
  return response || [];
}

// Update holiday type
export async function updateHolidayType(
  id: number, 
  data: UpdateHolidayTypePayload
): Promise<boolean> {
  const body = {
    jsonrpc: "2.0",
    id: 3,
    method: "model.school.holiday.type.write",
    params: [
      [id],
      data,
      {}
    ]
  };

  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || 'Failed to update holiday type');
  }
  return true;
}

// Delete holiday type
export async function deleteHolidayType(id: number): Promise<boolean> {
  const body = {
    jsonrpc: "2.0",
    id: 5,
    method: "model.school.holiday.type.delete",
    params: [
      [id],
      {}
    ]
  };

  const response = await trytonApiCall(body);
  if (response?.error) {
    throw new Error(response.error.message || 'Failed to delete holiday type');
  }
  return true;
}
