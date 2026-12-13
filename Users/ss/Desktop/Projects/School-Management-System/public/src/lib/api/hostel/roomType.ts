import { trytonApiCall } from '@/lib/utils';

export async function createRoomType({
    name,
    description = ''
  }: {
    name: string;
    description?: string;
  }) {
    const body = {
      jsonrpc: '2.0',
      id: 1,
      method: 'model.school.hostel.room.type.create',
      params: [
        [
          {
            name,
            description
          },
        ],
        {},
      ],
    };
  
    return trytonApiCall(body);
  }
  
  
  export async function fetchRoomType(offset = 0, limit = 10, filters: any[] = []) {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel.room.type.search_read',
      params: [
        filters,
        offset,
        limit,
        [["id", "desc"]], 
        ["id", "name", "description"],
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function fetchRoomTypeCount(filters: any[] = []) {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel.room.type.search_count',
      params: [
        filters,
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function deleteRoomType(id: number) {
    const body = {
      jsonrpc: '2.0',
      id: 504,
      method: 'model.school.hostel.room.type.delete',
      params: [
        [id],
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function updateRoomType({
    id,
    name,
    description = ''
  }: {
    id: number; 
    name?: string;
    description?: string
  }) {
    const body = {
      jsonrpc: '2.0',
      id: 5,
      method: 'model.school.hostel.room.type.write',
      params: [
        [id], 
        {
          ...(name && { name }),
          ...(description && { description })
        },
        {},
      ],
    };
  
    return trytonApiCall(body);
  }