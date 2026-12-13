import { trytonApiCall } from '@/lib/utils';

export interface CalendarEvent {
  id?: number;
  title: string;
  description?: string;
  from_datetime: {year: number, month: number, day: number, hour: number, minute: number, second: number};
  to_datetime: {year: number, month: number, day: number, hour: number, minute: number, second: number};
  color: string;
  event_type: string;
}

export interface Todo {
  id?: number;
  title: string;
  description?: string;
  task_date?: {year: number, month: number, day: number};
  is_completed: boolean;
  created_on?: {year: number, month: number, day: number};
  updated_on?: {year: number, month: number, day: number};
  is_deleted?: boolean;
  user?: {id: number, name: string};
}

// Calendar Event APIs
export async function fetchCalendarEvents(domain: any[] = [], offset: number = 0, limit: number | null = null) {
  const userId = (Number(localStorage.getItem("userId")) || 1);
  const session = localStorage.getItem("selectedSessionId");
  const currentSession = localStorage.getItem("currentSessionId");
  const sessionId = session || currentSession;
  domain.push([
    "OR",
    ["user", "=", userId],
    ["event_type", "=", "public"],
    [
      "AND",
      ["event_type", "=", "all_role"]
    ],
  ]);
  const tenant = (Number(localStorage.getItem("tenantIDs")));
  domain.push(["tenant","=",tenant],["session","=",Number(sessionId)]);
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.events.event.search_read_with_holidays',
    id: 1,
    params: [
      domain,
      offset,
      limit,
      null,
      ["id", "title", "description", "from_datetime", "to_datetime", "color", "event_type","user","target_role"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.events.event.search_count',
    id: 2,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}

export async function createCalendarEvent(event: CalendarEvent) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.events.event.create',
    id: 3,
    params: [[event], {}],
  };
  return trytonApiCall(body);
}

export async function updateCalendarEvent(id: number, event: Partial<CalendarEvent>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.events.event.write',
    id: 4,
    params: [[id], event, {}],
  };
  return trytonApiCall(body);
}

export async function deleteCalendarEvent(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.events.event.delete',
    id: 5,
    params: [[id], {}],
  };
  return trytonApiCall(body);
}

// Todo APIs
export async function fetchTodos(domain: any[] = [], offset: number = 0, limit: number | null = null) {
  const userId = (Number(localStorage.getItem("userId")) || 1);
  domain.push(["user", "=", userId]);
  domain.push(["created_on", "!=", null]);
  domain.push(["is_deleted", "=", false]);
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.calendar.todo.search_read',
    id: 6,
    params: [
      domain,
      offset,
      limit,
      [["created_on", "DESC"]],
      ["id", "title", "task_date", "is_completed", "created_on","updated_on","is_deleted","user"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: '2.0',
    method: 'model.school.calendar.todo.search_count',
    id: 7,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  return {
    result: response || [],
    count: countResponse || 0,
  };
}

export async function createTodo(todo: Partial<Todo>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.calendar.todo.create',
    id: 8,
    params: [[todo], {}],
  };
  return trytonApiCall(body);
}

export async function updateTodo(id: number, updates: Partial<Todo>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.calendar.todo.write',
    id: 9,
    params: [[id], updates, {}],
  };
  return trytonApiCall(body);
}

export async function deleteTodo(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.calendar.todo.delete',
    id: 10,
    params: [[id], {}],
  };
  return trytonApiCall(body);
}

