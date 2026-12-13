import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

export type Document = {
  id: number;
  title: string;
  attachmentUrl: string | null;
  attachmentFilename: string | null;
  createdBy: string;
};

// Function to get the role and ID for filtering
const getFilterParams = (searchParams: ReturnType<typeof useSearchParams>) => {
  const urlRole = searchParams.get('role');
  const urlId = searchParams.get('id');
  const storedRole = localStorage.getItem('productRole')?.toLowerCase();
  
  // For Parent role, use studentId; otherwise, use studentId for student and staffId for staff
  let storedId: string | null;
  if (storedRole === 'parent') {
    storedId = localStorage.getItem('studentId') || localStorage.getItem('student');
  } else {
    storedId = storedRole === 'student' ? localStorage.getItem('studentId') : localStorage.getItem('staffId');
  }

  return {
    role: urlRole ? urlRole.toLowerCase() : storedRole || '',
    id: urlId || storedId || '0'
  };
};

// Base API payload for fetching documents
const getBaseApiPayload = (isStudentOrParent: boolean, userId: string) => {
  const entityField = isStudentOrParent ? 'student' : 'staff';

  return {
    jsonrpc: "2.0",
    method: "model.school.my.document.search_read",
    params: [
      userId !== '0' ? [
        [entityField, "=", parseInt(userId)],
        ["is_deleted", "=", false]
      ] : [["is_deleted", "=", false]], // Fetch all non-deleted documents if no ID
      0,
      null,
      null,
      [
        "id",
        "title",
        "attachment_url",
        "attachment_filename",
        "attachment_key",
        "attachment_mime_type",
        "attachment_size",
        "upload_date"
      ],
      {}
    ],
    id: 4
  };
};

export const useStaffDocuments = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const { role, id: userId } = getFilterParams(searchParams);
  // Treat "parent" as equivalent to "student" for API purposes
  const isStudentOrParent = role.toLowerCase() === 'student' || role.toLowerCase() === 'parent';
  const allowedStaffRoles = ['it admin', 'teacher', 'librarian', 'receptionist', 'accountant'];
  const isAllowedUser = isStudentOrParent || allowedStaffRoles.includes(role.toLowerCase());

  // Fetch data from API
  const fetchStaffDocuments = async () => {
    if (!isAllowedUser) {
      setError("Invalid user role for accessing documents");
      setDocuments([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const apiPayload = getBaseApiPayload(isStudentOrParent, userId);
      const json = await trytonApiCall(apiPayload);
      if (json && json.length > 0) {
        const transformedDocuments = json.map((doc: any) => ({
          id: doc.id,
          title: doc.title || "Unknown",
          attachmentUrl: doc.attachment_url,
          attachmentFilename: doc.attachment_filename,
          createdBy: "Unknown" // Note: created_by not available in API; defaulting to "Unknown"
        }));
        setDocuments(transformedDocuments);
      } else {
        setDocuments([]);
      }
    } catch (err) {
      console.error("Error fetching document data:", err);
      setError("Failed to fetch document data");
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffDocuments();
  }, [searchParams]); // Re-fetch if searchParams change

  // Log documents changes
  useEffect(() => {
  }, [documents]);

  const uploadDocument = async (title: string, file: File): Promise<boolean> => {
    if (!isAllowedUser) {
      setError("Invalid user role for uploading documents");
      return false;
    }

    try {
      setError(null);
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read file'));
      });
      const base64Data = base64.split(',')[1];

      const entityId = parseInt(userId);
      if (!entityId || userId === '0') {
        throw new Error('User ID not found');
      }

      const docData = {
        title,
        ...(isStudentOrParent ? { student: entityId, staff: null } : { staff: entityId, student: null }),
        document_upload: base64Data,
        document_filename: file.name
      };

      const uploadPayload = {
        jsonrpc: "2.0",
        method: "model.school.my.document.create",
        params: [
          [docData],
          {}
        ],
        id: Date.now()
      };

      const result = await trytonApiCall(uploadPayload);
      if (result) {
        await fetchStaffDocuments(); // Refetch to update the list
        return true;
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      console.error("Error uploading document:", err);
      setError("Failed to upload document");
      return false;
    }
  };

  const refetch = () => fetchStaffDocuments();

  return {
    documents,
    loading,
    error,
    uploadDocument,
    refetch
  };
};