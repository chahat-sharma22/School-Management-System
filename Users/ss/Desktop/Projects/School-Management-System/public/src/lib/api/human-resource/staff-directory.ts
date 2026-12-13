import { trytonApiCall } from '@/lib/utils';
import { getCurrentTenantId } from "@/lib/utils";


export async function createStaff(data: Record<string, unknown>) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.create',
    id: 1,
    params: [
      [{ ...data }],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function listStaff(
  role: string,
  month: string | null,
  year: number | null,
  sessionId?: number | null
) {
  // 👇 Use your existing helper to get tenant ID dynamically
  const tenantId = getCurrentTenantId();

  if (!tenantId) {
    console.error("❌ Tenant ID not found. Please set it before calling API.");
    throw new Error("Tenant ID missing");
  }

  // 🧾 Prepare JSON-RPC body
  const body = {
    jsonrpc: "2.0",
    method: "model.school.staff.get_with_payroll",
    id: Date.now(),
    params: [
      role !== "all" ? Number(role) : null, // role_id
      month || null,                        // month
      year || null,                         // year
      Number(tenantId),                     // ✅ tenant_id from helper
      sessionId ?? null,                    // ✅ session_id (nullable)
      {},                                   // options
    ],
  };

  // 🔗 Call Tryton API
  return trytonApiCall(body);
}
export async function listStaffWithRole(filters: { role?: string | number } = {}) {
  let filteredStaff;
  if (filters.role) {
    const roleFilter = filters.role ? ['role', '=', Number(filters.role)] : [];
    filteredStaff = [roleFilter, ["is_disabled", "=", false]];
  } else {
    filteredStaff = [["is_disabled", "=", false]];
  }
  
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      filteredStaff,
      null,
      null,
      [['id', 'ASC']],
      [
        'id',
        'staff_id',
        'first_name',
        'last_name',
        'email',
        'department',
        'designation',
        'phone',
        'is_disabled',
        'role',
        'basic_salary',
        'epf_no',
        'pan_number'
      ],
      {},
    ],
  };
  const response = await trytonApiCall(body);
  
  return {
    result: Array.isArray(response) ? response : response?.result || [],
  };
}

export async function listDisabledStaffWithRole(filters: { role?: string | number } = {}) {
  let filteredStaff;
  if (filters.role) {
    const roleFilter = filters.role ? ['role', '=', Number(filters.role)] : [];
    filteredStaff = [roleFilter, ["is_disabled", "=", true]];
  } else {
    filteredStaff = [["is_disabled", "=", true]];
  }
  
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      filteredStaff,
      null,
      null,
      [['id', 'ASC']],
      [
        'id',
        'staff_id',
        'first_name',
        'last_name',
        'email',
        'department',
        'designation',
        'phone',
        'is_disabled',
        'role',
        'basic_salary',
        'epf_no',
      ],
      {},
    ],
  };
  const response = await trytonApiCall(body);
  
  return {
    result: Array.isArray(response) ? response : response?.result || [],
  };
}

export async function readStaff(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.read',
    id: 1,
    params: [
      [id],
      [
        'id',
        'staff_id',
        'role',
        'designation',
        'department',
        'first_name',
        'last_name',
        'father_name',
        'mother_name',
        'email',
        'gender',
        'date_of_birth',
        'date_of_joining',
        'phone',
        'emergency_contact',
        'marital_status',
        'photo',
        'address',
        'permanent_address',
        'qualification',
        'work_experience',
        'note',
        'pan_number',
        'epf_no',
        'basic_salary',
        'work_location',
        'work_shift',
        'contract_type',
        'medical_leave',
        'casual_leave',
        'maternity_leave',
        'sick_leave',
        'account_title',
        'bank_account_number',
        'bank_name',
        'ifsc_code',
        'bank_branch_name',
        'facebook_url',
        'twitter_url',
        'linkedin_url',
        'instagram_url',
        'documents.id',
        'documents.title',
        'documents.document',
        'documents.document_filename',
        'is_disabled',
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateStaff(id: number, updates: Record<string, unknown>) {
  const updateFields: Record<string, any> = { ...updates };

  if (updates.documents && Array.isArray(updates.documents)) {
    const operations: any[] = [];
    const documents = updates.documents as { id?: number; title: string; document: { __class__: string; base64: string } | null; document_filename: string }[];
    const deletedDocumentIds = updates.deletedDocumentIds as number[] | undefined;

    const newDocs = documents.filter((doc) => !doc.id && doc.document);
    if (newDocs.length) {
      operations.push([
        'create',
        newDocs.map((doc) => ({
          title: doc.title || null,
          document: doc.document || null,
          document_filename: doc.document_filename || null,
        })),
      ]);
    }

    const existingDocs = documents.filter((doc) => doc.id);
    if (existingDocs.length) {
      existingDocs.forEach((doc) => {
        operations.push([
          'write',
          [
            [doc.id],
            {
              title: doc.title || null,
              document: doc.document || null,
              document_filename: doc.document_filename || null,
            },
          ],
        ]);
      });
    }

    if (deletedDocumentIds?.length) {
      operations.push(['delete', deletedDocumentIds]);
    }

    if (operations.length) {
      updateFields.documents = operations;
    }
  }

  const documents = updateFields.documents as { id?: number; title: string; document: { __class__: string; base64: string } | null; document_filename: string }[];
  const newDocs = documents.filter((doc) => doc.id === undefined && !doc.document);
  if (newDocs.length) {
    delete updateFields.documents
  }

  delete updateFields.deletedDocumentIds;
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.write',
    id: 1,
    params: [
      [id],
      updateFields,
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function deleteStaff(id: number) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.delete',
    id: 1,
    params: [
      [id],
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function updateStaffStatus(id: number, is_disabled: boolean) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.write',
    id: 1,
    params: [
      [id],
      { is_disabled },
      {},
    ],
  };
  return trytonApiCall(body);
}

export async function revertPayrollStatus(payrollId: number, newStatus: string) {
  const body = {
    jsonrpc: '2.0',
    method: 'model.school.staff.payroll.write',
    id: 1,
    params: [
      [payrollId],
      { status: newStatus },
      {},
    ],
  };
  return trytonApiCall(body);
}