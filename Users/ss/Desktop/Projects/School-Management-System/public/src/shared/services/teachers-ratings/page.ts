import { useState, useEffect } from 'react';
import { trytonApiCall } from '@/lib/utils';

// Base API payload
const baseApiPayload = {
  jsonrpc: "2.0",
  method: "model.school.teacher.review.search_read",
  params: [
    [
      [
        "tenant",
        "=",
        Number(localStorage.getItem('tenantIDs'))
      ]
    ], // Domain: tenant = from localStorage
    0,
    100,
    [
      [
        "create_date",
        "desc"
      ]
    ], // Order by create_date desc
    [
      "id",
      "student.first_name",
      "student.last_name",
      "staff.staff_id",
      "staff.first_name",
      "staff.last_name",
      "rating",
      "comment",
      "status"
    ],
    {}
  ],
  id: 1
};

export type TeacherReviewEntry = {
  id: number;
  studentFirstName: string;
  studentLastName: string;
  staffId: number;
  staffFirstName: string;
  staffLastName: string;
  rating: number;
  comment: string | null;
  status: string;
};

export type ApproveReviewPayload = {
  reviewId: number;
};

export const useTeacherReviews = () => {
  const [reviewData, setReviewData] = useState<TeacherReviewEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Function to construct API payload (tenant from localStorage)
  const getApiPayload = () => {
    return { ...baseApiPayload };
  };

  // Fetch data from API
  const fetchTeacherReviews = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = getApiPayload();
      const json = await trytonApiCall(payload);
      
      if (json && Array.isArray(json) && json.length > 0) {
        const transformedReviews = json.map((entry: any) => {
          const student = entry["student."] || {};
          const staff = entry["staff."] || {};
          
          return {
            id: entry.id || 0,
            studentFirstName: student.first_name || "Unknown",
            studentLastName: student.last_name || "",
            staffId: Number(staff.staff_id || 0),
            staffFirstName: staff.first_name || "Unknown",
            staffLastName: staff.last_name || "",
            rating: Number(entry.rating?.decimal || entry.rating || 0),
            comment: entry.comment || null,
            status: entry.status || "Unknown"
          };
        });
        setReviewData(transformedReviews);
      } else {
        setReviewData([]);
      }
    } catch (err) {
      console.error("Error fetching teacher review data:", err);
      setError("Failed to fetch teacher review data");
      setReviewData([]);
    } finally {
      setLoading(false);
    }
  };

  // Approve teacher review
  const approveReview = async (reviewId: number) => {
    try {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.teacher.review.write",
        params: [
          [reviewId],
          {
            action: "approved"
          },
          {}
        ],
        id: 1
      };
      const result = await trytonApiCall(payload);
      // Refetch data after successful approval to update the UI
      await fetchTeacherReviews();
      return { success: true, data: result };
    } catch (err) {
      console.error("Error approving teacher review:", err);
      return { success: false, error: err };
    }
  };

  // Delete teacher review (soft delete)
  const deleteReview = async (reviewId: number) => {
    try {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.teacher.review.write",
        params: [
          [reviewId],
          {
            is_deleted: true
          },
          {}
        ],
        id: 1
      };
      const result = await trytonApiCall(payload);
      // Refetch data after successful deletion to update the UI
      await fetchTeacherReviews();
      return { success: true, data: result };
    } catch (err) {
      console.error("Error deleting teacher review:", err);
      return { success: false, error: err };
    }
  };

  useEffect(() => {
    fetchTeacherReviews();
  }, []); // Fetch on mount

  const refetch = () => fetchTeacherReviews();

  return {
    reviewData,
    loading,
    error,
    refetch,
    approveReview,
    deleteReview
  };
};