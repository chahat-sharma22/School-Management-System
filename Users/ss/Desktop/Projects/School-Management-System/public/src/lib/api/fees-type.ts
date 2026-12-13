import { trytonApiCall } from "@/lib/utils";

export async function listFeesTypes({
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
    jsonrpc: "2.0",
    method: "model.school.fees.type.search_read",
    id: 1,
    params: [[], offset, limit, null, ["id", "name", "fees_code", "description"], {}],
  };
  console.log('Attempting to fetch fees types with pagination:', JSON.stringify(body, null, 2));

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error('Fetch fees types error (pagination):', response.error);
      throw new Error(response.error.message || 'Failed to fetch fees types with pagination');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // If no data, try fallback
    if (result.length === 0 && offset === 0) {
      console.warn('No data returned with pagination, attempting original fetch');
      const fallbackBody = {
        jsonrpc: "2.0",
        method: "model.school.fees.type.search_read",
        id: 2,
        params: [[], 0, null, null, ["id", "name", "fees_code", "description"], {}],
      };
      console.log('Fetching all fees types:', JSON.stringify(fallbackBody, null, 2));

      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all fees types');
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
        jsonrpc: "2.0",
        method: "model.school.fees.type.search_count",
        id: 3,
        params: [[], {}],
      };
      console.log('Fetching fees types count:', JSON.stringify(countBody, null, 2));
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (countError: any) {
      console.warn('Count method failed, using result length as fallback:', countError);
      count = result.length;
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch fees types failed:', error);
    // Fallback to original call
    const fallbackBody = {
      jsonrpc: "2.0",
      method: "model.school.fees.type.search_read",
      id: 4,
      params: [[], 0, null, null, ["id", "name", "fees_code", "description"], {}],
    };
    console.log('Retrying with original fetch:', JSON.stringify(fallbackBody, null, 2));

    try {
      const fallbackResponse = await trytonApiCall(fallbackBody);
      if (fallbackResponse?.error) {
        console.error('Fallback fetch error:', fallbackResponse.error);
        throw new Error(fallbackResponse.error.message || 'Failed to fetch all fees types');
      }

      const allData = Array.isArray(fallbackResponse) ? fallbackResponse : fallbackResponse?.result || [];
      const paginatedData = allData.slice(offset, offset + limit);
      return {
        result: paginatedData,
        count: allData.length,
      };
    } catch (fallbackError: any) {
      console.error('Fallback fetch failed:', fallbackError);
      throw new Error(`Failed to fetch fees types: ${fallbackError.message || 'Unknown error'}`);
    }
  }
}

export async function createFeesType(data: { name: string; fees_code: string; description?: string }) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.type.create",
    id: 1,
    params: [[data], {}],
  });
}

export async function getFeesTypeById(id: string) {
  const result = await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.type.read",
    id: 1,
    params: [[parseInt(id)], ["id", "name", "fees_code", "description"], {}],
  });
  return result ? result[0] : null;
}

export async function updateFeesType(id: string, data: { name?: string; fees_code?: string; description?: string }) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.type.write",
    id: 3,
    params: [[parseInt(id)], data, {}],
  });
}

export async function deleteFeesType(id: number) {
  return await trytonApiCall({
    jsonrpc: "2.0",
    method: "model.school.fees.type.delete",
    id: 4,
    params: [[id], {}],
  });
}