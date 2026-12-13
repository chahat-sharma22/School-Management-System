import { trytonApiCall } from "../utils";

export interface IncomePayload {
  income_head: number;
  name: string;
  invoice_number?: string | null;
  date: string;
  amount: number;
  description?: string | null;
  documents?: { id?: number; document: string | null; document_filename: string; description?: string }[];
  deletedDocumentIds?: number[];
}

export async function createIncome(payload: IncomePayload) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.create',
    id: 1,
    params: [
      [
        {
          income_head: payload.income_head,
          name: payload.name,
          invoice_number: payload.invoice_number || null,
          date: payload.date,
          amount: payload.amount,
          description: payload.description || null,
          documents: payload.documents?.length ? [["create", payload.documents.map(doc => ({
            document_upload: doc.document || null,
            document_upload_filename: doc.document_filename || null,
            description: doc.description || '',
          }))]] : [],
        }
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to create income');
  return data.result;
}

export async function updateIncome(id: number, updates: Partial<IncomePayload>, originalDocuments: { id: number }[] = []) {
  const {
    income_head,
    name,
    invoice_number,
    date,
    amount,
    description,
    documents,
    deletedDocumentIds,
  } = updates;
  const updateFields: Record<string, any> = {};
  if (income_head !== undefined) updateFields.income_head = income_head;
  if (name !== undefined) updateFields.name = name;
  if (invoice_number !== undefined) updateFields.invoice_number = invoice_number;
  if (date !== undefined) updateFields.date = date;
  if (amount !== undefined) updateFields.amount = amount;
  if (description !== undefined) updateFields.description = description;

  if (deletedDocumentIds?.length || documents?.length) {
    const operations: any[] = [];

    if (documents && documents.length > 0) {
      const newDocs = documents.filter(doc => !doc.id);
      if (newDocs.length) {
        operations.push(["create", newDocs.map(doc => ({
          document_upload: doc.document || null,
          document_upload_filename: doc.document_filename || null,
          description: doc.description || '',
        }))]);
      }
      const existingDocs = documents.filter(doc => doc.id);
      if (existingDocs.length) {
        existingDocs.forEach(doc => {
          const originalDoc = originalDocuments.find(orig => orig.id === doc.id);
          if (
            !originalDoc ||
            (doc.document_filename || '') !== ((originalDoc as any).document_filename || '') ||
            (doc.description || '') !== ((originalDoc as any).description || '')
          ) {
            operations.push(["write", [[doc.id], {
              document_upload: doc.document || null,
              document_upload_filename: doc.document_filename || null,
              description: doc.description || '',
            }]]);
          }
        });
      }
    }

    if (deletedDocumentIds?.length) {
      operations.push(["delete", deletedDocumentIds]);
    }

    if (operations.length) {
      updateFields.documents = operations;
    }
  }

  if (Object.keys(updateFields).length) {
    const body = {
      jsonrpc: '2.0',
      method: 'model.school.income.write',
      id: 3,
      params: [
        [id],
        updateFields,
        {}
      ]
    };
    console.log("Update income body:", JSON.stringify(body, null, 2));
    const data = await trytonApiCall(body);
    if (data?.error) {
      console.error("Update income error:", data.error);
      throw new Error(data.error.message || 'Failed to update income');
    }
    return data && typeof data.result !== "undefined" ? data.result : null;
  }

  return null;
}

export async function fetchIncomes(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.income.search_read",
    id: 2,
    params: [
      domain,
      offset,
      limit,
      [["id", "DESC"], ["date", "DESC"]],
      fields || [
        "id",
        "name",
        "invoice_number",
        "amount",
        "date",
        "description",
        "income_head",
        "documents.id",
        "documents.attachment_filename",
        "documents.attachment_url",
        "documents.description",
      ],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.income.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch incomes");

  return {
    result: Array.isArray(response) ? response : response?.result || [],
    count: countResponse || 0,
  };
}

export async function fetchDocumentDetails(ids: number[]) {
  if (!ids.length) return [];
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.document.read',
    id: 5,
    params: [
      ids,
      ['id', 'attachment_url', 'attachment_filename', 'description'],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to fetch document details');
  return Array.isArray(data) ? data : data.result || [];
}

export async function deleteIncome(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.delete',
    id: 4,
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete income');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function createIncomeHead(payload: { name: string; description?: string }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.income.head.create",
    id: 1,
    params: [
      [payload],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to create income head");
  return data.result;
}

export async function fetchIncomeHeads(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.income.head.search_read",
    id: 2,
    params: [
      domain,
      offset,
      limit,
      [["name", "ASC"]],
      fields || ["id", "name", "description"],
      {}
    ]
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.income.head.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch income heads");

  // Normalize response to ensure result is always an array
  let result = [];
  if (Array.isArray(response)) {
    result = response;
  } else if (response?.result) {
    result = Array.isArray(response.result) ? response.result : [response.result];
  }

  return {
    result,
    count: countResponse?.result || countResponse || 0,
  };
}

export async function updateIncomeHead(id: number, updates: { name: string; description?: string }) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.head.write',
    id: 3,
    params: [
      [id],
      updates,
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to update income head');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function deleteIncomeHead(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.head.delete',
    id: 4,
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete income head');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function fetchIncomeByName(name: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.income.search_read',
    id: 5,
    params: [
      [["name", "ilike", name]],
      0,
      null,
      null,
      [
        'id',
        'name',
        'invoice_number',
        'amount',
        'date',
        'description',
        'income_head',
        'documents.id',
        'documents.document_filename',
        'documents.document',
        'documents.description',
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to search incomes');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.result)) return data.result;
  return [];
}