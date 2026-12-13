import { trytonApiCall } from "@/lib/utils";
import { getCurrentTenantId } from "@/lib/utils";

// === Tenant Id from store
const tenantId = getCurrentTenantId();

// Dashboard API Response Types
export interface DashboardTotals {
  students: number;
  staff: number;
  student_head_count?: number;
}

export interface DashboardWidgets {
  fees_awaiting_payment: {
    count: number;
    total: number;
  };
  converted_leads: {
    won: number;
    total: number;
  };
  student_present_today: {
    present: number;
    total: number;
  };
  staff_present_today: {
    present: number;
    total: number;
  };
  staff_approved_leaves?: {
    approved: number;
    total: number;
  };
  student_approved_leaves?: {
    approved: number;
    total: number;
  };
}

export interface AttendanceToday {
  present: number;
  late: number;
  absent: number;
  half_day: number;
  total: number;
}

export interface IncomeCurrentMonth {
  name: string;
  amount: number;
}

export interface ExpenseCurrentMonth {
  name: string;
  amount: number;
}

export interface FeesCollectionAndExpensesForMonth {
  month: number; // 1-12
  days: number[];
  income: number[]; // fees collection per day
  expense: number[]; // expenses per day
}

export interface FeesCollectionAndExpensesForYear {
  month: string;
  total_income: number;
  total_expense: number;
}

export interface MonthlyTotalsNew {
  fees_collection: number;
  expenses: number;
}

export interface LibraryOverview {
  due_for_return: number;
  due_percentage: number;
  returned: number;
  returned_percentage: number;
  issued_out_of: number;
  total_books: number;
  issued_percentage: number;
  available_out_of: number;
  available_percentage: number;
}

export interface EnquiryOverview {
  active: number;
  won: number;
  passive: number;
  lost: number;
  dead: number;
}

export interface FeesOverview {
  unpaid: number;
  partial: number;
  paid: number;
}

export interface TeacherDashboardData {
  success: boolean;
  teacher: {
    name: string;
    assignments: any[];
  };
  students_total: number;
  attendance_today: AttendanceToday;
  upcoming_classes_count: number;
  widgets: {
    student_present_today: {
      present: number;
      total: number;
    };
  };
}

export interface ReceptionistDashboardData {
  success: boolean;
  widgets: {
    converted_leads: {
      won: number;
      total: number;
    };
    student_present_today: {
      present: number;
      total: number;
    };
  };
  enquiry_overview: {
    active: number;
    won: number;
    passive: number;
    lost: number;
    dead: number;
  };
  totals: {
    students: number;
  };
}

export interface LibrarianDashboardData {
  success: boolean;
  totals: {
    students: number;
    staff: number;
  };
  widgets: {
    student_present_today: {
      present: number;
      total: number;
    };
    staff_present_today: {
      present: number;
      total: number;
    };
  };
  attendance_today: AttendanceToday;
  staff_attendance_today: AttendanceToday;
  headcounts: {
    "Super Admin": number;
    "Admin": number;
    "Teacher": number;
    "Accountant": number;
    "Librarian": number;
    "Receptionist": number;
  };
  library_overview: {
    due_for_return: number;
    due_percentage: number;
    returned: number;
    returned_percentage: number;
    issued_out_of: number;
    total_books: number;
    issued_percentage: number;
    available_out_of: number;
    available_percentage: number;
    members_total: number;
  };
}

export interface DashboardData {
  success: boolean;
  totals: DashboardTotals;
  widgets: DashboardWidgets;
  attendance_today: AttendanceToday;
  staff_attendance_today: AttendanceToday;
  income_current_month: IncomeCurrentMonth[];
  expense_current_month: ExpenseCurrentMonth[];
  fees_collection_and_expenses_for_month: FeesCollectionAndExpensesForMonth;
  fees_collection_and_expenses_for_year: FeesCollectionAndExpensesForYear[];
  monthly_totals: MonthlyTotalsNew;
  library_overview: LibraryOverview;
  enquiry_overview: EnquiryOverview;
  fees_overview: FeesOverview;
  // Role tiles from payload
  total_it_admin?: number;
  total_teacher?: number;
  total_accountant?: number;
  total_librarian?: number;
  total_receptionist?: number;
  total_super_admin?: number;
}

// Dashboard API Service
export class DashboardAPI {
  /**
   * Get dashboard overview data for super admin
   */
  static async getSuperAdminOverview(): Promise<DashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.super_admin.get_overview",
        params: [tenantId, {}]
      };

    

      const data = await trytonApiCall(body);
     

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      console.error('Dashboard API Error:', error);
      throw error;
    }
  }

  /**
   * Get dashboard overview data for school admin
   */
  static async getSchoolAdminOverview(): Promise<DashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.school_admin.get_overview",
        params: [tenantId, {}]
      };

     

      const data = await trytonApiCall(body);
    

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      
      throw error;
    }
  }

  /**
   * Get dashboard overview data for accountant
   */
  static async getAccountantOverview(): Promise<DashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.accountant.get_overview",
        params: [tenantId, {}]
      };

      const data = await trytonApiCall(body);

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      console.error('Accountant Dashboard API Error:', error);
      throw error;
    }
  }

  /**
   * Get dashboard overview data for teacher
   */
  static async getTeacherOverview(): Promise<TeacherDashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.teacher.get_overview",
        params: [tenantId, {}]
      };

      const data = await trytonApiCall(body);

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      console.error('Teacher Dashboard API Error:', error);
      throw error;
    }
  }

  /**
   * Get dashboard overview data for librarian
   */
  static async getLibrarianOverview(): Promise<LibrarianDashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.librarian.get_overview",
        params: [tenantId, {}]
      };

      const data = await trytonApiCall(body);

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      console.error('Librarian Dashboard API Error:', error);
      throw error;
    }
  }

  /**
   * Get dashboard overview data for receptionist
   */
  static async getReceptionistOverview(): Promise<ReceptionistDashboardData> {
    try {
      const body = {
        jsonrpc: "2.0",
        method: "model.school.dashboard.receptionist.get_overview",
        params: [tenantId, {}]
      };

      const data = await trytonApiCall(body);

      if (!data) {
        throw new Error("No data received from server");
      }

      if (data.error) {
        throw new Error(data.error.message || data.error || "Failed to fetch dashboard data");
      }

      return data.result || data;
    } catch (error) {
      console.error('Receptionist Dashboard API Error:', error);
      throw error;
    }
  }
}

export default DashboardAPI;
