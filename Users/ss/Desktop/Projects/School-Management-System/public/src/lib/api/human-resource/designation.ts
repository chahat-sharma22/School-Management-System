import { trytonApiCall } from '@/lib/utils';

export async function createDesignation(name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.create',
    id: 1,
    params: [
      [
        {
          name,
        },
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listDesignations({
  offset = 0,
  limit = 10,
}: {
  offset?: number;
  limit?: number;
} = {}) {
  // Validate inputs
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error('Invalid offset: Must be a non-negative integer');
  }
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error('Invalid limit: Must be a positive integer');
  }

  // Try server-side pagination with sorting by create_date DESC
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.search_read',
    id: 1,
    params: [
      [], // domain
      offset, // offset
      limit, // limit
      [["create_date", "DESC"]], // order
      ['id', 'name'], // fields
      {},
    ],
  };
  console.log('Attempting to fetch designations with pagination:', JSON.stringify(body, null, 2));

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error('Fetch designations error (pagination):', response.error);
      throw new Error(response.error.message || 'Failed to fetch designations with pagination');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // If no data and offset > 0, log potential backend issue
    if (result.length === 0 && offset > 0) {
      console.warn(`No data returned for offset=${offset}, limit=${limit}. Backend may not support pagination.`);
    }

    // If no data at offset=0, try fallback with id DESC
    if (result.length === 0 && offset === 0) {
      console.warn('No data returned with pagination at offset=0, attempting original fetch');
      const fallbackBody = {
        jsonrpc: '2.0',
        method: 'model.school.designation.search_read',
        id: 2,
        params: [
          [], // domain
          0, // offset
          null, // limit
          [["id", "DESC"]], // order
          ['id', 'name'], // fields
          {},
        ],
      };
      console.log('Fetching all designations:', JSON.stringify(fallbackBody, null, 2));

      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all designations');
      }

      const allData = Array.isArray(fallbackResponse) ? fallbackResponse : fallbackResponse?.result || [];
      const paginatedData = allData.slice(offset, offset + limit);
      return {
        result: paginatedData,
        count: allData.length,
      };
    }

    // Attempt to fetch total count
    let count;
    try {
      const countBody = {
        jsonrpc: '2.0',
        method: 'model.school.designation.search_count',
        id: 3,
        params: [[], {}],
      };
      console.log('Fetching designations count:', JSON.stringify(countBody, null, 2));
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
      console.log(`Total designations count: ${count}`);
    } catch (countError: any) {
      console.warn('Count method failed, using result length as fallback:', countError);
      count = result.length;
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch designations failed:', error);
    // Fallback to original call with id DESC
    const fallbackBody = {
      jsonrpc: '2.0',
      method: 'model.school.designation.search_read',
      id: 4,
      params: [
        [], // domain
        0, // offset
        null, // limit
        [["id", "DESC"]], // order
        ['id', 'name'], // fields
        {},
      ],
    };
    console.log('Retrying with original fetch:', JSON.stringify(fallbackBody, null, 2));

    try {
      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all designations');
      }

      const allData = Array.isArray(fallbackResponse) ? fallbackResponse : fallbackResponse?.result || [];
      const paginatedData = allData.slice(offset, offset + limit);
      return {
        result: paginatedData,
        count: allData.length,
      };
    } catch (fallbackError: any) {
      console.error('Fallback fetch failed:', fallbackError);
      throw new Error(`Failed to fetch designations: ${fallbackError.message || 'Unknown error'}`);
    }
  }
}

// Keep the original function for backward compatibility
export async function listDesignationsOriginal() {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.search_read',
    id: 1,
    params: [
      [], // domain
      0, // offset
      null, // limit
      [["create_date", "DESC"]], // order
      ['id', 'name'], // fields
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function readDesignation(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.read',
    id: 1,
    params: [
      [id],
      ['id', 'name'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateDesignation(id: number, name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.write',
    id: 1,
    params: [
      [id],
      { name },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteDesignation(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.designation.delete',
    id: 1,
    params: [
      [id],
      {}
    ],
  };
  return trytonApiCall(body);
}