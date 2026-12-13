import { trytonApiCall } from '@/lib/utils';

export interface BookIssuePayload {
  book: number;
  member: number;
  due_date: string;
}

export async function issueBook(payload: BookIssuePayload) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.book.issue.create",
    id: 1,
    params: [
      [payload],
      {}
    ]
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to issue book');
    }
    return response.result;
  } catch (error: any) {
    console.error('Issue book failed:', error);
    throw error;
  }
}

export async function getLibraryMemberDetails(id: number, memberType: 'student' | 'staff') {
    const body = {
      jsonrpc: "2.0",
      method: "model.school.library.member.search_read",
      id: 1,
      params: [
        [
          [memberType, "=", id]
        ],
        0,
        null,
        null,
        [
          "id",
          "member_id",
          "library_card_no",
          "member_type",
          "student",
          "staff",
          "name",
          "admission_no",
          "phone",
          "email",
          "membership_date",
          "status",
          "max_books_allowed",
          "current_books_issued",
          "student.qr_code_url",
          "student.bar_code_url",
          "student.qr_code_key",
          "student.bar_code_key",
          "student.gender",
          "student.date_of_birth",
          "student.current_academic_year",
          "student.current_academic_year.name",
          "student.student_photo_url",
          "staff.qr_code_url",
          "staff.bar_code_url",
          "staff.qr_code_key",
          "staff.bar_code_key",
          "staff.gender",
          "staff.date_of_birth",
          "staff.designation",
          "staff.designation.name",
          "staff.attachment_url"
        ],
        {}
      ],
    };
  
    try {
      const response = await trytonApiCall(body);
      if (response?.error) {
        throw new Error(response.error.message || 'Failed to fetch library member details');
      }
  
      const result = Array.isArray(response) ? response : response?.result || [];
      return result.length > 0 ? result[0] : null;
    } catch (error: any) {
      console.error('Fetch library member details failed:', error);
      throw error;
    }
  }

// Fetch issued books for a member
export interface IssuedBookRecord {
  id: number;
  issue_id?: number | null;
  book?: number | [number, string] | null;
  issue_date?: string | null;
  due_date?: string | null;
  return_date?: string | null;
}

export async function fetchIssuedBooksByMember(
  memberId: number,
  offset: number = 0,
  limit: number | null = null,
  order: [string, 'ASC' | 'DESC'][] = [["issue_date", "ASC"]],
  fields: string[] = [
    "id",
    "book",
    "book.book_title",
    "book.book_number",
    "issue_date",
    "due_date",
    "return_date"
  ],
  searchFilter: any[] = []
): Promise<{ result: IssuedBookRecord[]; count: number }> {
  // Combine member filter with search filter
  const baseFilter = [["member", "=", memberId]];
  const combinedFilter = searchFilter.length > 0 
    ? ["AND", baseFilter, searchFilter]
    : baseFilter;

  const body = {
    id: 301,
    method: "model.school.library.book.issue.search_read",
    params: [
      combinedFilter,
      offset,
      limit,
      order,
      fields,
      {}
    ],
    jsonrpc: "2.0"
  };

  try {
    const response = await trytonApiCall(body);
    
    // Fetch total count using search_count
    const countBody = {
      jsonrpc: "2.0",
      method: "model.school.library.book.issue.search_count",
      id: 302,
      params: [combinedFilter, {}],
    };
    const countResponse = await trytonApiCall(countBody);

    if (response?.error) {
      throw new Error(response.error.message || 'Failed to fetch issued books');
    }

    return {
      result: Array.isArray(response) ? response : response?.result || [],
      count: countResponse || 0,
    };
  } catch (error: any) {
    console.error('Fetch issued books failed:', error);
    throw error;
  }
}

// Return a book
export async function returnBook(issueId: number, returnDate: string) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.library.book.issue.write",
    id: 3,
    params: [
      [issueId],
      {
        return_date: returnDate,
        status: "returned"
      },
      {}
    ]
  };

  try {
    const response = await trytonApiCall(body);
    if (response?.error) {
      throw new Error(response.error.message || 'Failed to return book');
    }
    return response;
  } catch (error: any) {
    console.error('Return book failed:', error);
    throw error;
  }
}