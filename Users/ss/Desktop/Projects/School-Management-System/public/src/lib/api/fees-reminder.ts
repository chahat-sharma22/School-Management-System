import { trytonApiCall } from "@/lib/utils";

export async function createFeesReminder(reminders: Array<{ action: boolean; reminder_type: string; days: number }>) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.fees.reminder.create",
    id: 1,
    params: [reminders, {}],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to create fees reminder');
  return data.result;
}

export async function fetchFeesReminders(
  fields: string[] = ["id", "action", "reminder_type", "days"],
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.fees.reminder.search_read",
    id: 2,
    params: [
      domain,
      0,
      1000, // Fetch up to 1000 records, like fetchIncomes
      [["id", "DESC"]],
      fields,
      {},
    ],
  };
  console.log('Fetching fees reminders:', JSON.stringify(body, null, 2)); // Debug log

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      console.error('Fetch fees reminders error:', response.error);
      throw new Error(response.error.message || 'Failed to fetch fees reminders');
    }

    // Normalize response
    let result = [];
    if (Array.isArray(response)) {
      result = response;
    } else if (response?.result) {
      result = Array.isArray(response.result) ? response.result : [response.result];
    }

    console.log('Fetch fees reminders response:', { result, count: result.length }); // Debug log
    return {
      result,
      count: result.length, // Use result length as count, like fetchIncomes
    };
  } catch (error: any) {
    console.error('Fetch fees reminders failed:', error);
    throw new Error(`Failed to fetch fees reminders: ${error.message || 'Unknown error'}`);
  }
}

export async function updateFeesReminder(id: number, data: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.fees.reminder.write",
    id: 3,
    params: [[id], data, {}],
  };
  const dataResponse = await trytonApiCall(body);
  if (dataResponse?.error) throw new Error(dataResponse.error.message || 'Failed to update fees reminder');
  return dataResponse && typeof dataResponse.result !== "undefined" ? dataResponse.result : null;
}

export async function deleteFeesReminder(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.fees.reminder.delete",
    id: 4,
    params: [[id], {}],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete fees reminder');
  return data && typeof data.result !== "undefined" ? data.result : null;
}