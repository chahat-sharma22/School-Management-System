import { useState, useEffect } from 'react';
import { trytonApiCall } from '@/lib/utils';

// Base API payload
const baseApiPayload = {
  method: "model.school.class.timetable.search_read",
  params: [
    [], // Domain will be updated based on class and section ids
    0,
    null,
    null,
    [
      "staff.staff_id",
      "staff.first_name",
      "staff.last_name",
      "staff.role.name",
      "staff.email",
      "staff.phone",
      "staff.average_rating",
      "staff.rating.rating",
      "subject.name",
      "subject.code",
      "class_",
      "section",
      "room_no",
      "day",
      "time_from",
      "time_to",
      "student_review_comment",
      "student_review_status"
    ],
    {}
  ],
  jsonrpc: "2.0"
};

export type TeacherReviewEntry = {
  id: number;
  day: string;
  timeFrom: string;
  timeTo: string;
  roomNo: string;
  subject: string;
  subjectCode: string;
  subjectId: number;
  classId: number;
  sectionId: number;
  staffId: number;
  staff: number;
  staffName: string;
  staffRole: string;
  staffEmail: string;
  staffPhone: string;
  averageRating: number;
  ratings: number[];
  reviewStatus: string | null;
  reviewComment: string | null;
};

export type CreateReviewPayload = {
  student: number;
  staff: number;
  subject: number;
  rating: number;
  comment: string;
};

export const useTeacherReviews = () => {
  const [reviewData, setReviewData] = useState<TeacherReviewEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Helper function to parse time object
  const parseTime = (timeObj: any): string => {
    if (!timeObj || timeObj.__class__ !== "time") return "Invalid Time";
    const { hour, minute } = timeObj;
    const date = new Date();
    date.setHours(hour, minute, 0, 0);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  };

  // Function to get the class and section IDs from localStorage
  const getFilterIds = (): { classId: string | null; sectionId: string | null } => {
    return {
      classId: localStorage.getItem('classId'),
      sectionId: localStorage.getItem('sectionId')
    };
  };

  // Function to construct API payload based on filter IDs
  const getApiPayload = () => {
    const payload = { ...baseApiPayload };
    const { classId, sectionId } = getFilterIds();
    const classNum = classId ? Number(classId) : null;
    const sectionNum = sectionId ? Number(sectionId) : null;
    if (classNum && sectionNum) {
      payload.params[0] = [
        ["class_", "=", classNum],
        ["section", "=", sectionNum]
      ];
    } else {
      payload.params[0] = [];
    }
    return payload;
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
          const staff = entry["staff."] || {};
          const ratingsArray = entry["staff."]["rating."] || [];
          const role = staff["role."] || {};
          const reviewStatus = entry.student_review_status
            ? entry.student_review_status.charAt(0).toUpperCase() + entry.student_review_status.slice(1)
            : null;
          
          return {
            id: entry.id || 0,
            day: entry.day || "Unknown",
            timeFrom: parseTime(entry.time_from),
            timeTo: parseTime(entry.time_to),
            roomNo: entry.room_no || "Unknown",
            subject: entry["subject."].name || "N/A",
            subjectCode: entry["subject."].code || "N/A",
            subjectId: entry["subject."].id || 0,
            classId: Number(entry.class_ || 0),
            sectionId: Number(entry.section || 0),
            staffId: Number(staff.staff_id || 0),
            staff: Number(staff.id || 0),
            staffName: `${staff.first_name || ''} ${staff.last_name || ''}`.trim() || "Unknown",
            staffRole: role.name || "Unknown",
            staffEmail: staff.email || "Unknown",
            staffPhone: staff.phone || "Unknown",
            averageRating: Number(staff.average_rating?.decimal || staff.average_rating || 0),
            ratings: Array.isArray(ratingsArray) 
              ? ratingsArray.map((r: any) => Number(r.rating?.decimal || 0))
              : [],
            reviewStatus,
            reviewComment: entry.student_review_comment || null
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

  // Create teacher review(s)
  const createReview = async (reviews: CreateReviewPayload[]) => {
    try {
      const payload = {
        jsonrpc: "2.0",
        method: "model.school.teacher.review.create",
        params: [reviews, {}],
        id: 1
      };
      const result = await trytonApiCall(payload);
      // Refetch data after successful creation to update the UI
      await fetchTeacherReviews();
      return { success: true, data: result };
    } catch (err) {
      console.error("Error creating teacher review:", err);
      return { success: false, error: err };
    }
  };

  useEffect(() => {
    fetchTeacherReviews();
  }, []); // Fetch on mount

  // Log reviewData changes
  useEffect(() => {
  }, [reviewData]);

  const refetch = () => fetchTeacherReviews();

  return {
    reviewData,
    loading,
    error,
    refetch,
    createReview
  };
};