import { trytonApiCall } from "@/lib/utils";

export const getHostelReport = async (
  classId: number | null,
  sectionId: number | null,
  hostelId: number | null,
  page: number | null,
  size: number | null,
  searchQuery: string | ""
) => {
  const offset = page && size ? (page - 1) * size : null;

  const body = {
    method: "model.school.hostel.reports.get_student_hostel_report",
    params: [
      classId ?? null,
      sectionId ?? null,
      hostelId ?? null,
      offset,
      size,
      searchQuery,
      {},
    ],
    id: 1,
  };

  try {
    const response = await trytonApiCall(body);
    return response; // or return response.result if API wraps data in `result`
  } catch (error) {
    console.error("Error fetching hostel student report:", error);
    throw error;
  }
};
