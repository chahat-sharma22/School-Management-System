import { trytonApiCall } from '@/lib/utils';

export async function createHostelRoom({
    hostel,
    room_no,
    room_type,
    no_of_bed,
    cost_per_bed,
    description = ''
  }: {
    hostel: number;
    room_no: string;
    room_type: number;
    no_of_bed: number;
    cost_per_bed: string; 
    description?: string;
  }) {
    const body = {
      jsonrpc: '2.0',
      id: 3,
      method: 'model.school.hostel_room.create',
      params: [
        [
          {
            hostel,
            room_no,
            room_type,
            no_of_bed,
            cost_per_bed,
            description
          }
        ],
        {}
      ]
    };
  
    return trytonApiCall(body);
  }
  
  
  export async function fetchHostelRoom(offset = 0, limit = 10, filters: any[] = []) {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel_room.search_read',
      params: [
        filters,
        offset,
        limit,
        [["id", "desc"]], 
        [
            "id",
            "room_no",
            "description",
            "no_of_bed",
            "hostel.name",
            "cost_per_bed",
            "room_type.name",
            "active",
            "tenant.id",
            "tenant.name"
        ],
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function fetchHostelRoomCount(filters: any[] = []) {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel_room.search_count',
      params: [
        filters,
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function deleteHostelRoom(id: number) {
    const body = {
      jsonrpc: '2.0',
      id: 504,
      method: 'model.school.hostel_room.delete',
      params: [
        [id],
        {}
      ]
    };
    return trytonApiCall(body);
  }
  
  export async function updateHostelRoom({
    id,
    hostel,
    room_no,
    room_type,
    no_of_bed,
    cost_per_bed,
    description = ''
  }: {
    id: number;
    hostel?: number;
    room_no?: string;
    room_type?: number;
    no_of_bed?: number;
    cost_per_bed?: string; 
    description?: string;
  }) {
    const body = {
      jsonrpc: '2.0',
      id: 5,
      method: 'model.school.hostel_room.write',
      params: [
        [id], 
        {
          ...(hostel && { hostel }),
          ...(room_no && { room_no }),
          ...(room_type && { room_type }),
          ...(no_of_bed && { no_of_bed }),
          ...(cost_per_bed && { cost_per_bed }),
          ...(description && { description })
        },
        {},
      ],
    };
  
    return trytonApiCall(body);
  }

  export async function fetchHostelOriginal() {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel.search_read',
      params: [
        [],
        null,
        null,
        [["id", "desc"]], 
        ["id", "name"],
        {}
      ]
    };
    return trytonApiCall(body);
  }

  export async function fetchRoomType() {
    const body = {
      jsonrpc: '2.0',
      id: 501,
      method: 'model.school.hostel.room.type.search_read',
      params: [
        [],
        null,
        null,
        [["id", "desc"]], 
        ["id", "name"],
        {}
      ]
    };
    return trytonApiCall(body);
  }