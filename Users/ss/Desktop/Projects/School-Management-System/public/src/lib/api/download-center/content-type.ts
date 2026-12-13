import { trytonApiCall } from '@/lib/utils';

export async function createContentType(name: string, description: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.type.create',
    id: 1,
    params: [
      [
        {
          name,
          description,
        },
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listContentTypes({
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

  // Try server-side pagination
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.type.search_read',
    id: 1,
    params: [
      [['active', '=', true]], // domain
      offset, // offset
      limit, // limit
      [["id", "DESC"]], 
      ['id', 'name', 'description', 'active'], // fields
      {},
    ],
  };
  console.log('Attempting to fetch content types with pagination:', JSON.stringify(body, null, 2));

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error('Fetch content types error (pagination):', response.error);
      throw new Error(response.error.message || 'Failed to fetch content types with pagination');
    }

    const result = Array.isArray(response) ? response : response?.result || [];

    // If no data and offset > 0, log potential backend issue
    if (result.length === 0 && offset > 0) {
      console.warn(`No data returned for offset=${offset}, limit=${limit}. Backend may not support pagination.`);
    }

    // If no data at offset=0, try fallback without pagination
    if (result.length === 0 && offset === 0) {
      console.warn('No data returned with pagination at offset=0, attempting original fetch');
      const fallbackBody = {
        jsonrpc: '2.0',
        method: 'model.school.content.type.search_read',
        id: 2,
        params: [
          [['active', '=', true]], // domain
          0, // offset
          null, // limit
          null, // order
          ['id', 'name', 'description', 'active'], // fields
          {},
        ],
      };
      console.log('Fetching all content types:', JSON.stringify(fallbackBody, null, 2));

      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all content types');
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
        method: 'model.school.content.type.search_count',
        id: 3,
        params: [[['active', '=', true]], {}],
      };
      console.log('Fetching content types count:', JSON.stringify(countBody, null, 2));
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
      console.log(`Total content types count: ${count}`);
    } catch (countError: any) {
      console.warn('Count method failed, using result length as fallback:', countError);
      count = result.length;
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch content types failed:', error);
    // Fallback to original call
    const fallbackBody = {
      jsonrpc: '2.0',
      method: 'model.school.content.type.search_read',
      id: 4,
      params: [
        [['active', '=', true]], // domain
        0, // offset
        null, // limit
        null, // order
        ['id', 'name', 'description', 'active'], // fields
        {},
      ],
    };
    console.log('Retrying with original fetch:', JSON.stringify(fallbackBody, null, 2));

    try {
      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all content types');
      }

      const allData = Array.isArray(fallbackResponse) ? fallbackResponse : fallbackResponse?.result || [];
      const paginatedData = allData.slice(offset, offset + limit);
      return {
        result: paginatedData,
        count: allData.length,
      };
    } catch (fallbackError: any) {
      console.error('Fallback fetch failed:', fallbackError);
      throw new Error(`Failed to fetch content types: ${fallbackError.message || 'Unknown error'}`);
    }
  }
}

export async function readContentType(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.type.read',
    id: 1,
    params: [
      [id],
      ['id', 'name', 'description', 'active'],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateContentType(id: number, name: string, description: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.type.write',
    id: 1,
    params: [
      [id],
      { name, description },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteContentType(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.content.type.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}