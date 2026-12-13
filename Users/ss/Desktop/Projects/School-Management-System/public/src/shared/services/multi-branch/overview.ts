import { trytonApiCall } from "@/lib/utils";
// import { userAgent } from "next/server";

export const fetchOverview = async () => {
  const result = await trytonApiCall({
    id: 2,
    method: "model.school.multi.branch.reports.get_overview",
    params: [{}],
  });

  // Return formatted data safely
  return result
    ? {
        fees_details: Array.isArray(result.fees_details)
          ? result.fees_details.map((item: any) => ({
              branch: item.branch || "",
              current_session: item.current_session || "",
              total_students: Number(item.total_students || 0),
              total_fees: Number(item.total_fees || 0),
              total_paid_fees: Number(item.total_paid_fees || 0),
              total_balance_fees: Number(item.total_balance_fees || 0),
            }))
          : [],

        transport_fees_details: Array.isArray(result.transport_fees_details)
          ? result.transport_fees_details.map((item: any) => ({
              branch: item.branch || "",
              current_session: item.current_session || "",
              total_fees: Number(item.total_fees || 0),
              total_paid_fees: Number(item.total_paid_fees || 0),
              total_balance_fees: Number(item.total_balance_fees || 0),
            }))
          : [],

        student_admission: Array.isArray(result.student_admission)
          ? result.student_admission.map((item: any) => ({
              branch: item.branch || "",
              current_session: item.current_session || "",
              admissions: Number(item.admissions || 0),
            }))
          : [],

        library_details: Array.isArray(result.library_details)
          ? result.library_details.map((item: any) => ({
              branch: item.branch || "",
              total_books: Number(item.total_books || 0),
              members: Number(item.members || 0),
              book_issued: Number(item.book_issued || 0),
            }))
          : [],

        alumni_students: Array.isArray(result.alumni_students)
          ? result.alumni_students.map((item: any) => ({
              branch: item.branch || "",
              alumni_students: Number(item.alumni_students || 0),
            }))
          : [],

        staff_payroll: Array.isArray(result.staff_payroll)
          ? result.staff_payroll.map((item: any) => ({
              branch: item.branch || "",
              total_staff: Number(item.total_staff || 0),
              payroll_generated: Number(item.payroll_generated|| 0),
              payroll_not_Generated: Number(item.payroll_not_generated|| 0),
              payroll_paid: Number(item.payroll_paid || 0),
              net_amount:Number(item.net_amount),
              paid_amount:Number(item.paid_amount)
            }))
          : [],
          staff_attendance: Array.isArray(result.staff_attendance)
          ? result.staff_attendance.map((item: any) => ({
              branch: item.branch || "",
              total_staff: Number(item.total_staff || 0),
              present: Number(item.present|| 0),
              absent: Number(item.absent|| 0),
            }))
          : [],

          user_log_details: Array.isArray(result.user_log_details)
          ? result.user_log_details.map((item: any) => ({
              branch: item.branch || "",
              total_user_log: Number(item.total_user_log || 0),
            }))
          : [],
      }
    : {};
};
