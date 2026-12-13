import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { trytonApiCall } from '@/lib/utils';

// Incident search_read API payload
const incidentApiPayload = (studentId: number) => ({
  jsonrpc: "2.0",
  method: "model.school.student.incident.search_read",
  id: 1,
  params: [
    [["student", "=", studentId]],
    0,
    null,
    null,
    [
      "id",
      "date",
      "description",
      "behaviour_points.incident_type_title",
      "behaviour_points.points_assigned",
      "behaviour_points.assigned_by"
    ],
    {}
  ]
});

// Comment search_read API payload
const commentApiPayload = {
  jsonrpc: "2.0",
  method: "model.school.student.incident.comment.search_read",
  id: 1,
  params: [
    [], // Will be updated dynamically with incident ID
    0,
    null,
    null,
    [
      "comment_text",
      "commented_by.name",
      "commented_by.role.name",
      "create_date",
      "commented_by.avatar"
    ],
    {}
  ]
};

export type Comment = {
  commentText: string;
  commentedBy: string;
  commentedByRole: string;
  id: number;
  timestamp?: string;
  avatar?: string;
};

export type BehaviourPoint = {
  incidentType: string;
  pointsAssigned: number;
  assignedBy: string;
  id: number;
};

export type IncidentEntry = {
  id: number;
  date: string;
  description: string;
  behaviourPoints: BehaviourPoint[];
};

export const useStudentIncidents = () => {
  const [incidentData, setIncidentData] = useState<IncidentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedComments, setSelectedComments] = useState<Comment[]>([]);
  const searchParams = useSearchParams();

  // Determine student ID based on role and params
  const getStudentId = () => {
    const role = searchParams.get('role');
    const id = searchParams.get('id');
    if (role === 'student' && id) {
      return Number(id);
    }
    return Number(localStorage.getItem("studentId") || localStorage.getItem("student"));
  };

  // Helper function to parse date or datetime object
  const parseDateTime = (dateObj: any): Date | null => {
    if (!dateObj || !dateObj.__class__) return null;
    if (dateObj.__class__ === "date") {
      const { year, month, day } = dateObj;
      return new Date(year, month - 1, day);
    } else if (dateObj.__class__ === "datetime") {
      const { year, month, day, hour, minute, second, microsecond } = dateObj;
      return new Date(year, month - 1, day, hour || 0, minute || 0, second || 0, microsecond / 1000 || 0);
    }
    return null;
  };

  // Helper function to format date
  const formatDate = (dateObj: any): string => {
    const date = parseDateTime(dateObj);
    return date ? date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }) : "Invalid Date";
  };

  // Helper function to format timestamp
  const formatTimestamp = (dateObj: any): string => {
    const date = parseDateTime(dateObj);
    return date ? date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
      hour12: true
    }) : "Unknown";
  };

  // Fetch comments for a specific incident
  const fetchCommentsForIncident = async (incidentId: number): Promise<Comment[]> => {
    try {
      const updatedCommentPayload = {
        ...commentApiPayload,
        params: [
          [["student_incident", "=", incidentId]],
          ...commentApiPayload.params.slice(1)
        ]
      };
      const json = await trytonApiCall(updatedCommentPayload);
      const comments = (json || []).map((comment: any) => {
        const avatarObj = comment["commented_by."]?.avatar;
        const avatarBase64 = avatarObj?.__class__ === "bytes" && avatarObj.base64 ? avatarObj.base64 : null;
        const avatarDataUrl = avatarBase64 ? `data:image/jpeg;base64,${avatarBase64}` : "/placeholder-avatar.png";
        return {
          id: comment.id,
          commentText: comment.comment_text || "",
          commentedBy: comment["commented_by."]?.name || "Unknown",
          commentedByRole: comment["commented_by."]?.["role."]?.name || "Unknown",
          timestamp: formatTimestamp(comment.create_date),
          avatar: avatarDataUrl
        };
      });
      setSelectedComments(comments);
      return comments;
    } catch (err) {
      console.error(`Error fetching comments for incident ${incidentId}:`, err);
      throw err;
    }
  };

  // Fetch incidents
  const fetchStudentIncidents = async () => {
    try {
      setLoading(true);
      setError(null);

      const studentId = getStudentId();
      const incidentJson = await trytonApiCall(incidentApiPayload(studentId));
      
      if (incidentJson && incidentJson.length > 0) {
        const transformedIncidents = incidentJson.map((incident: any) => {
          const date = formatDate(incident.date);
          const description = incident.description || "No description";

          const behaviourPoints = (incident["behaviour_points."] || []).map((bp: any) => ({
            incidentType: bp.incident_type_title || "Unknown",
            pointsAssigned: Number(bp.points_assigned || 0),
            assignedBy: bp.assigned_by || "Unknown",
            id: bp.id
          }));

          return {
            id: incident.id,
            date,
            description,
            behaviourPoints,
          };
        });
        setIncidentData(transformedIncidents);
      } else {
        setIncidentData([]);
      }
    } catch (err) {
      console.error("Error fetching incident data:", err);
      setError("Failed to fetch incident data");
      setIncidentData([]);
    } finally {
      setLoading(false);
    }
  };

  const addCommentToIncident = async (incidentId: number, text: string) => {
    try {
      const createPayload = {
        jsonrpc: "2.0",
        method: "model.school.student.incident.comment.create",
        id: 1,
        params: [
          [{
            student_incident: incidentId,
            comment_text: text,
          }],
          {}
        ]
      };
      await trytonApiCall(createPayload);
      // Fetch updated comments for the incident
      const updatedComments = await fetchCommentsForIncident(incidentId);
      setSelectedComments(updatedComments);
    } catch (err) {
      console.error(`Error adding comment to incident ${incidentId}:`, err);
      throw err;
    }
  };

  useEffect(() => {
    fetchStudentIncidents();
  }, [searchParams]);

  const refetch = () => fetchStudentIncidents();

  return {
    incidentData,
    loading,
    error,
    refetch,
    fetchCommentsForIncident,
    addCommentToIncident,
    selectedComments,
    setSelectedComments
  };
};