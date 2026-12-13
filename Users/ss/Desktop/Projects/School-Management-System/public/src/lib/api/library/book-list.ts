import { trytonApiCall } from "../../utils";

export interface BookPayload {
  book_title: string;
  book_number: string;
  isbn_number?: string | null;
  author: string;
  publisher?: string | null;
  subject?: string | null;
  rack_number?: string | null;
  quantity: number;
  book_price?: number | null;
  post_date: string;
  description?: string | null;
  documents?: { id?: number; document: string | null; document_filename: string; description?: string }[];
  deletedDocumentIds?: number[];
}

export async function createBook(payload: BookPayload) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.create',
    id: 1,
    params: [
      [
        {
          book_title: payload.book_title,
          book_number: payload.book_number,
          isbn_number: payload.isbn_number || null,
          author: payload.author,
          publisher: payload.publisher || null,
          subject: payload.subject || null,
          rack_number: payload.rack_number || null,
          quantity: payload.quantity,
          book_price: payload.book_price || null,
          post_date: payload.post_date,
          description: payload.description || null,
        }
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to create book');
  return data.result;
}

export async function updateBook(id: number, updates: Partial<BookPayload>, originalDocuments: { id: number }[] = []) {
  const {
    book_title,
    book_number,
    isbn_number,
    author,
    publisher,
    subject,
    rack_number,
    quantity,
    book_price,
    post_date,
    description,
    documents,
    deletedDocumentIds,
  } = updates;
  const updateFields: Record<string, any> = {};
  if (book_title !== undefined) updateFields.book_title = book_title;
  if (book_number !== undefined) updateFields.book_number = book_number;
  if (isbn_number !== undefined) updateFields.isbn_number = isbn_number;
  if (author !== undefined) updateFields.author = author;
  if (publisher !== undefined) updateFields.publisher = publisher;
  if (subject !== undefined) updateFields.subject = subject;
  if (rack_number !== undefined) updateFields.rack_number = rack_number;
  if (quantity !== undefined) updateFields.quantity = quantity;
  if (book_price !== undefined) updateFields.book_price = book_price;
  if (post_date !== undefined) updateFields.post_date = post_date;
  if (description !== undefined) updateFields.description = description;

  if (deletedDocumentIds?.length || documents?.length) {
    const operations: any[] = [];

    if (documents && documents.length > 0) {
      const newDocs = documents.filter(doc => !doc.id);
      if (newDocs.length) {
        operations.push(["create", newDocs.map(doc => ({
          document: doc.document || null,
          document_filename: doc.document_filename || null,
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
              document: doc.document || null,
              document_filename: doc.document_filename || null,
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
      method: 'model.school.library.book.write',
      id: 4,
      params: [
        [id],
        updateFields,
        {}
      ]
    };
    const data = await trytonApiCall(body);
    if (data?.error) {
      console.error("Update book error:", data.error);
      throw new Error(data.error.message || 'Failed to update book');
    }
    return data && typeof data.result !== "undefined" ? data.result : null;
  }

  return null;
}

export async function fetchBooks(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.book.search_read",
    id: 101,
    params: [
      domain,
      offset,
      limit,
      [["id", "DESC"]],
      fields || [
        "id",
        "book_title",
        "book_number",
        "isbn_number",
        "author",
        "publisher",
        "subject",
        "rack_number",
        "quantity",
        "available",
        "book_price",
        "post_date",
        "description"
      ],
      {},
    ],
  };
  const response = await trytonApiCall(body);

  const countBody = {
    jsonrpc: "2.0",
    method: "model.school.library.book.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch books");

  return {
    result: Array.isArray(response) ? response : response?.result || [],
    count: countResponse || 0,
  };
}

export async function fetchDocumentDetails(ids: number[]) {
  if (!ids.length) return [];
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.document.read',
    id: 5,
    params: [
      ids,
      ['id', 'document_filename', 'document', 'description'],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to fetch document details');
  return Array.isArray(data) ? data : data.result || [];
}

export async function deleteBook(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.delete',
    id: 5,
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete book');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function createBookCategory(payload: { name: string; description?: string }) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.book.category.create",
    id: 1,
    params: [
      [payload],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || "Failed to create book category");
  return data.result;
}

export async function fetchBookCategories(
  fields?: string[],
  offset: number = 0,
  limit: number = 10,
  domain: any[] = []
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.book.category.search_read",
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
    method: "model.school.library.book.category.search_count",
    id: 3,
    params: [domain, {}],
  };
  const countResponse = await trytonApiCall(countBody);

  if (response?.error) throw new Error(response.error.message || "Failed to fetch book categories");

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

export async function updateBookCategory(id: number, updates: { name: string; description?: string }) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.category.write',
    id: 3,
    params: [
      [id],
      updates,
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to update book category');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function deleteBookCategory(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.category.delete',
    id: 4,
    params: [
      [id],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to delete book category');
  return data && typeof data.result !== "undefined" ? data.result : null;
}

export async function fetchBookByTitle(title: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.library.book.search_read',
    id: 5,
    params: [
      [["book_title", "ilike", title]],
      0,
      null,
      null,
      [
        'id',
        'book_title',
        'book_number',
        'isbn_number',
        'author',
        'publisher',
        'subject',
        'rack_number',
        'quantity',
        'book_price',
        'post_date',
        'description',
        'documents.id',
        'documents.document_filename',
        'documents.document',
        'documents.description',
      ],
      {}
    ]
  };
  const data = await trytonApiCall(body);
  if (data?.error) throw new Error(data.error.message || 'Failed to search books');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.result)) return data.result;
  return [];
}