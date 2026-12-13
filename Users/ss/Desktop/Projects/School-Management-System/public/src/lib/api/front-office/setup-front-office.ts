import { trytonApiCall } from "@/lib/utils";

// Types
export interface Purpose {
  id?: number;
  name: string;
  description?: string;
  active?: boolean;
}

export interface ComplaintType {
  id?: number;
  name: string;
  description?: string;
  active?: boolean;
}

export interface Source {
  id?: number;
  name: string;
  description?: string;
  active?: boolean;
}

export interface Reference {
  id?: number;
  name: string;
  description?: string;
  active?: boolean;
}

// Purpose API Functions
export async function listPurposes({
  offset = 0,
  limit = 10,
  search = "",
}: {
  offset?: number;
  limit?: number;
  search?: string;
} = {}) {
  const domain: any[] = [];
  if (search) {
    domain.push(["name", "ilike", search]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.purpose.search_read",
    id: 1,
    params: [domain, offset, limit, [["id", "DESC"]], ["id", "name", "description", "active"], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch purposes');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.purpose.search_count",
      id: 2,
      params: [domain, {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch purposes failed:', error);
    throw error;
  }
}

export async function createPurpose(data: { name: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.purpose.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create purpose');
    }
    return response;
  } catch (error: any) {
    console.error('Create purpose failed:', error);
    throw error;
  }
}

export async function updatePurpose(id: number, data: { name?: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.purpose.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update purpose');
    }
    return response;
  } catch (error: any) {
    console.error('Update purpose failed:', error);
    throw error;
  }
}

export async function deletePurpose(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.purpose.delete",
    id: 1,
    params: [[id],{}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete purpose');
    }
    return response;
  } catch (error: any) {
    console.error('Delete purpose failed:', error);
    throw error;
  }
}

export async function disablePurpose(id: number) {
  return updatePurpose(id, { active: false });
}

// Complaint Type API Functions
export async function listComplaintTypes({
  offset = 0,
  limit = 10,
  search = "",
}: {
  offset?: number;
  limit?: number;
  search?: string;
} = {}) {
  const domain: any[] = [];
  if (search) {
    domain.push(["name", "ilike", search]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint_type.search_read",
    id: 1,
    params: [domain, offset, limit, [["id", "DESC"]], ["id", "name", "description", "active"], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch complaint types');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.complaint_type.search_count",
      id: 2,
      params: [domain, {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch complaint types failed:', error);
    throw error;
  }
}

export async function createComplaintType(data: { name: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint_type.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create complaint type');
    }
    return response;
  } catch (error: any) {
    console.error('Create complaint type failed:', error);
    throw error;
  }
}

export async function updateComplaintType(id: number, data: { name?: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint_type.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update complaint type');
    }
    return response;
  } catch (error: any) {
    console.error('Update complaint type failed:', error);
    throw error;
  }
}

export async function deleteComplaintType(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.complaint_type.delete",
    id: 1,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete complaint type');
    }
    return response;
  } catch (error: any) {
    console.error('Delete complaint type failed:', error);
    throw error;
  }
}

export async function disableComplaintType(id: number) {
  return updateComplaintType(id, { active: false });
}

// Source API Functions
export async function listSources({
  offset = 0,
  limit = 10,
  search = "",
}: {
  offset?: number;
  limit?: number;
  search?: string;
} = {}) {
  const domain: any[] = [];
  if (search) {
    domain.push(["name", "ilike", search]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.source.search_read",
    id: 1,
    params: [domain, offset, limit, [["id", "DESC"]], ["id", "name", "description", "active"], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch sources');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.source.search_count",
      id: 2,
      params: [domain, {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch sources failed:', error);
    throw error;
  }
}

export async function createSource(data: { name: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.source.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create source');
    }
    return response;
  } catch (error: any) {
    console.error('Create source failed:', error);
    throw error;
  }
}

export async function updateSource(id: number, data: { name?: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.source.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update source');
    }
    return response;
  } catch (error: any) {
    console.error('Update source failed:', error);
    throw error;
  }
}

export async function deleteSource(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.source.delete",
    id: 1,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete source');
    }
    return response;
  } catch (error: any) {
    console.error('Delete source failed:', error);
    throw error;
  }
}

export async function disableSource(id: number) {
  return updateSource(id, { active: false });
}

// Reference API Functions
export async function listReferences({
  offset = 0,
  limit = 10,
  search = "",
}: {
  offset?: number;
  limit?: number;
  search?: string;
} = {}) {
  const domain: any[] = [];
  if (search) {
    domain.push(["name", "ilike", search]);
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.reference.search_read",
    id: 1,
    params: [domain, offset, limit, [["id", "DESC"]], ["id", "name", "description", "active"], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch references');
    }

    const result = Array.isArray(response) ? response : response?.result || [];
    
    // Get total count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.front_office.reference.search_count",
      id: 2,
      params: [domain, {}],
    };
    
    let count = result.length;
    try {
      const countResponse = await trytonApiCall(countBody);
      count = countResponse?.result || countResponse || result.length;
    } catch (error) {
      console.warn('Count method failed, using result length as fallback:', error);
    }

    return {
      result,
      count,
    };
  } catch (error: any) {
    console.error('Fetch references failed:', error);
    throw error;
  }
}

export async function createReference(data: { name: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.reference.create",
    id: 1,
    params: [[{ ...data, active: data.active ?? true }], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to create reference');
    }
    return response;
  } catch (error: any) {
    console.error('Create reference failed:', error);
    throw error;
  }
}

export async function updateReference(id: number, data: { name?: string; description?: string; active?: boolean }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.reference.write",
    id: 1,
    params: [[id], data, {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to update reference');
    }
    return response;
  } catch (error: any) {
    console.error('Update reference failed:', error);
    throw error;
  }
}

export async function deleteReference(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.front_office.reference.delete",
    id: 1,
    params: [[id], {}],
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to delete reference');
    }
    return response;
  } catch (error: any) {
    console.error('Delete reference failed:', error);
    throw error;
  }
}

export async function disableReference(id: number) {
  return updateReference(id, { active: false });
}
