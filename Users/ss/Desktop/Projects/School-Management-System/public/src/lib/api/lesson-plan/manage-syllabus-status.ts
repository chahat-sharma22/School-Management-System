import { trytonApiCall } from '@/lib/utils';

// Toggle Topic Completion API
export async function toggleTopicCompletion({
  topic_name_id,
  completion_date = null,
  action = 'incomplete',
}: {
  topic_name_id: number;
  completion_date?: string | null;
  action?: 'complete' | 'incomplete';
}) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.topic_name.toggle_completion',
    params: [
      topic_name_id,             // topic_name_id
      completion_date ?? null,   // completion_date (nullable)
      action,                    // action: 'complete' | 'incomplete'
      {},                        // context
    ],
    id: 105,
  };

  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to toggle topic completion');
  return data?.result;
}
