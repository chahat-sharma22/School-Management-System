import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

export type TimelineEntry = {
  id: number;
  title: string;
  description: string;
  attachmentUrl: string | null;
  attachmentFilename: string | null;
  timelineDate?: string;
  createdBy?: string;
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

// API payload for fetching timeline entries
const getApiPayload = (isStudentOrParent: boolean, userId: string) => {
  const entityField = isStudentOrParent ? 'student' : 'staff';
  const model = isStudentOrParent ? 'model.school.student.timeline' : 'model.school.student.timeline';

  return {
    jsonrpc: "2.0",
    method: `${model}.search_read`,
    params: [
      [
        [entityField, "=", parseInt(userId || '0')],
        ["is_deleted", "=", false]
      ],
      0,
      null,
      [
        ["timeline_date", "DESC"],
        ["id", "DESC"]
      ],
      [
        "id",
        "title",
        "description",
        "attachment_url",
        "attachment_filename",
        "timeline_date"
      ],
      {}
    ],
    id: 32
  };
};

export const useTimeline = () => {
  const [timelineEntries, setTimelineEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const { role, id: userId } = getFilterParams(searchParams);
  // Treat "parent" as equivalent to "student" for API purposes
  const isStudentOrParent = role.toLowerCase() === 'student' || role.toLowerCase() === 'parent';
  const allowedStaffRoles = ['it admin', 'teacher', 'librarian', 'receptionist', 'accountant'];
  const isAllowedUser = isStudentOrParent || allowedStaffRoles.includes(role.toLowerCase());

  // Fetch data from API
  const fetchTimeline = async () => {
    if (!isAllowedUser) {
      setError("Invalid user role for accessing timeline");
      setTimelineEntries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const apiPayload = getApiPayload(isStudentOrParent, userId);
      const json = await trytonApiCall(apiPayload);
      if (json && json.length > 0) {
        const entries = json;
        if (entries.length > 0) {
          const transformedEntries = entries.map((entry: any) => {
            let timelineDateStr: string | undefined;
            if (entry.timeline_date && typeof entry.timeline_date === 'object' && entry.timeline_date.__class__ === 'date') {
              const { year, month, day } = entry.timeline_date;
              timelineDateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            } else if (typeof entry.timeline_date === 'string') {
              timelineDateStr = entry.timeline_date;
            }

            return {
              id: entry.id,
              title: entry.title || "Unknown",
              description: entry.description || "",
              attachmentUrl: entry.attachment_url,
              attachmentFilename: entry.attachment_filename,
              timelineDate: timelineDateStr,
              createdBy: "Unknown" // Note: created_by not available; defaulting to "Unknown"
            };
          });
          setTimelineEntries(transformedEntries);
        } else {
          setTimelineEntries([]);
        }
      } else {
        setTimelineEntries([]);
      }
    } catch (err) {
      console.error("Error fetching timeline data:", err);
      setError("Failed to fetch timeline data");
      setTimelineEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [searchParams]); // Re-fetch if searchParams change

  // Log timeline changes
  useEffect(() => {
  }, [timelineEntries]);

  const createTimelineEntry = async (
    title: string,
    description: string,
    timelineDate: string,
    file?: File
  ): Promise<boolean> => {
    if (!isAllowedUser) {
      setError("Invalid user role for creating timeline entries");
      return false;
    }

    try {
      setError(null);
      const entityId = parseInt(userId);
      if (!entityId || userId === '0') {
        throw new Error('User ID not found');
      }

      const entryData: any = {
        title,
        description,
        timeline_date: timelineDate,
        ...(isStudentOrParent ? { student: entityId, staff: null } : { staff: entityId, student: null })
      };

      if (file) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Failed to read file'));
        });
        const base64Data = base64.split(',')[1];
        entryData.document_upload = base64Data;
        entryData.document_filename = file.name;
      }

      const model = isStudentOrParent ? 'model.school.student.timeline' : 'model.school.student.timeline';
      const createPayload = {
        jsonrpc: "2.0",
        method: `${model}.create`,
        params: [
          [entryData],
          {}
        ]
      };

      const result = await trytonApiCall(createPayload);
      if (result) {
        await fetchTimeline(); // Refetch to update the list
        return true;
      } else {
        throw new Error('Creation failed');
      }
    } catch (err) {
      console.error("Error creating timeline entry:", err);
      setError("Failed to create timeline entry");
      return false;
    }
  };

  const updateTimelineEntry = async (
    id: number,
    title: string,
    description: string,
    timelineDate: string,
    file?: File
  ): Promise<boolean> => {
    if (!isAllowedUser) {
      setError("Invalid user role for updating timeline entries");
      return false;
    }

    try {
      setError(null);
      const entityId = parseInt(userId);
      if (!entityId || userId === '0') {
        throw new Error('User ID not found');
      }

      const entryData: any = {
        title,
        description,
        timeline_date: timelineDate,
        ...(isStudentOrParent ? { student: entityId, staff: null } : { staff: entityId, student: null })
      };

      if (file) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Failed to read file'));
        });
        const base64Data = base64.split(',')[1];
        entryData.document_upload = base64Data;
        entryData.document_filename = file.name;
      }

      const model = isStudentOrParent ? 'model.school.student.timeline' : 'model.school.student.timeline';
      const updatePayload = {
        jsonrpc: "2.0",
        method: `${model}.write`,
        params: [
          [id],
          entryData,
          {}
        ]
      };

      const result = await trytonApiCall(updatePayload);
      if (result || result == null) {
        await fetchTimeline(); // Refetch to update the list
        return true;
      } else {
        throw new Error('Update failed');
      }
    } catch (err) {
      console.error("Error updating timeline entry:", err);
      setError("Failed to update timeline entry");
      return false;
    }
  };

  const deleteTimelineEntry = async (id: number): Promise<boolean> => {
    if (!isAllowedUser) {
      setError("Invalid user role for deleting timeline entries");
      return false;
    }

    try {
      setError(null);
      const model = isStudentOrParent ? 'model.school.student.timeline' : 'model.school.student.timeline';
      const deletePayload = {
        jsonrpc: "2.0",
        method: `${model}.write`,
        params: [
          [id],
          {
            is_deleted: true
          },
          {}
        ],
        id: 31
      };

      const result = await trytonApiCall(deletePayload);
      if (result || result == null) {
        await fetchTimeline(); // Refetch to update the list
        return true;
      } else {
        throw new Error('Deletion failed');
      }
    } catch (err) {
      console.error("Error deleting timeline entry:", err);
      setError("Failed to delete timeline entry");
      return false;
    }
  };

  const refetch = () => fetchTimeline();

  return {
    timelineEntries,
    loading,
    error,
    createTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    refetch
  };
};