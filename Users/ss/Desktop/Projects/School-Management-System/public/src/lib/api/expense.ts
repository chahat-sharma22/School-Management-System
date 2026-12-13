import { trytonApiCall } from "../utils";

export interface ExpensePayload {
  expense_head: number;
  name: string;
  invoice_number?: string | null;
  date: string;
  amount: number;
  description?: string | null;
  documents?: { id?: number; document: string | null; document_filename: string; description?: string; }[];
  deletedDocumentIds?: number[];
}

export async function createExpense(payload: ExpensePayload) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.create",
    id: 1,
    params: [
      [
        {
          expense_head: payload.expense_head,
          name: payload.name,
          invoice_number: payload.invoice_number || null,
          date: payload.date,
          amount: payload.amount,
          description: payload.description || null,
          documents: payload.documents?.length
            ? [
              [
                "create",
                payload.documents.map((doc) => ({
                  document_upload: doc.document || null,
                  document_upload_filename: doc.document_filename || null,
                  description: doc.description || "",
                })),
              ],
            ]
            : [],
        },
      ],
      {},
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to create expense");
  return data.result;
}

export async function updateExpense(id: number, updates: Partial<ExpensePayload>, originalDocuments: { id: number; document_filename?: string; description?: string; document?: string }[] = []) {
  const { expense_head, name, invoice_number, date, amount, description, documents, deletedDocumentIds } = updates;
  const updateFields: Record<string, any> = {};

  if (expense_head !== undefined) updateFields.expense_head = expense_head;
  if (name !== undefined) updateFields.name = name;
  if (invoice_number !== undefined) updateFields.invoice_number = invoice_number;
  if (date !== undefined) updateFields.date = date;
  if (amount !== undefined) updateFields.amount = amount;
  if (description !== undefined) updateFields.description = description;

  const operations: any[] = [];
  if (documents && documents.length > 0) {
    const newDocs = documents.filter((doc) => !doc.id);
    if (newDocs.length) {
      operations.push([
        "create",
        newDocs.map((doc) => ({
          document_upload: doc.document || null,
          document_upload_filename: doc.document_filename || null,
          description: doc.description || "",
          expense: id,
        })),
      ]);
    }
    const existingDocs = documents.filter((doc) => doc.id);
    if (existingDocs.length) {
      existingDocs.forEach((doc) => {
        const originalDoc = originalDocuments.find((orig) => orig.id === doc.id);
        if (
          !originalDoc ||
          doc.document_filename !== originalDoc.document_filename ||
          doc.description !== originalDoc.description ||
          doc.document !== originalDoc.document
        ) {
          operations.push([
            "write",
            [
              [doc.id],
              {
                document_upload: doc.document || null,
                document_upload_filename: doc.document_filename || null,
                description: doc.description || "",
              },
            ],
          ]);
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

  if (Object.keys(updateFields).length) {
    const body = {
      jsonrpc: "2.0",
      method: "model.school.expense.write",
      id: 3,
      params: [[id], updateFields, {}],
    };
    console.log("Update expense body:", JSON.stringify(body, null, 2));
    const data = await trytonApiCall(body);
    if (data?.error) {
      console.error("Update expense error:", data.error);
      throw new Error(data.error.message || "Failed to update expense");
    }
    return data && typeof data.result !== "undefined" ? data.result : null;
  }

  return null;
}

export async function fetchAllExpenses(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.search_read",
    id: 2,
    params: [
      domain,
      offset,
      limit,
      [["date", "DESC"], ["id", "DESC"]],
      fields || [
        "id",
        "name",
        "invoice_number",
        "amount",
        "date",
        "description",
        "expense_head",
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
    method: "model.school.expense.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch expenses");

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

export async function fetchDocumentDetails(ids: number[]) {
  if (!ids.length) return [];
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.document.read",
    id: 5,
    params: [ids, ["id", "attachment_filename", "attachment_url", "description"], {}],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to fetch document details");
  return Array.isArray(data) ? data : data.result || [];
}

export async function deleteExpense(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.delete",
    id: 4,
    params: [[id], {}],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to delete expense");
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function fetchExpenseByName(name: string) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.search_read",
    id: 5,
    params: [
      [["name", "ilike", `%${name}%`]],
      0,
      null,
      null,
      [
        "id",
        "name",
        "invoice_number",
        "amount",
        "date",
        "description",
        "expense_head",
        "documents.id",
        "documents.attachment_filename",
        "documents.attachment_url",
        "documents.description",
      ],
      {},
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to search expenses");
  return Array.isArray(data) ? data : data.result || [];
}

export async function fetchOfflineBankPayments(
  domain = [],
  fields = [
    "id",
    "payment_id",
    "payment_date",
    "student",
    "class_.name",
    "fees_group",
    "fee_type",
    "mode",
    "paid_amount",
    "discount",
    "fine",
    "student.admission_no",
    "student.first_name",
    "student.mobile_number",
    "student.email",
    "student.class_.name",
    "status",
    "create_date",
    "status_date"
  ]
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.fees.payment.search_read",
    id: 2,
    params: [domain, 0, null, null, fields, {}],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to fetch offline bank payments");
  return Array.isArray(data) ? data : data.result || [];
}

export async function createExpenseHead(payload: { name: string; description?: string }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.head.create",
    id: 1,
    params: [
      [payload],
      {},
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to create expense head");
  return data.result;
}

export async function fetchExpenseHeads(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.head.search_read",
    id: 2,
    params: [
      domain,
      offset,
      limit,
      [["name", "ASC"]],
      fields || ["id", "name", "description"],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.expense.head.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch expense heads");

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

export async function updateExpenseHead(id: number, updates: { name: string; description?: string }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.head.write",
    id: 3,
    params: [
      [id],
      updates,
      {},
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to update expense head");
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function deleteExpenseHead(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.expense.head.delete",
    id: 4,
    params: [
      [id],
      {},
    ],
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to delete expense head");
  return data && typeof data.result !== "undefined" ? data.result : null;
}