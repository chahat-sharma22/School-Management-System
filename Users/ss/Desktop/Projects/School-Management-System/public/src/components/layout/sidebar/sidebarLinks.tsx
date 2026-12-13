import {
  BsFillDiagram3Fill,
  BsQrCode,
  BsGraphUpArrow,
} from "react-icons/bs";
import { GrPlan } from "react-icons/gr";
import { IoSettings, IoCheckbox } from "react-icons/io5";
import { FaRegNewspaper, FaUserPlus } from "react-icons/fa6";
import { PiPersonSimpleCircleFill } from "react-icons/pi";
import { TbSpeakerphone } from "react-icons/tb";
import { SlCalender } from "react-icons/sl";
import { FaGgCircle } from "react-icons/fa";
import { FaDollarSign } from "react-icons/fa";
import { MdAllInbox } from "react-icons/md";

import {
  MdAccountBalanceWallet,
  MdTableRows,
  MdReviews,
  MdSchool,
  MdLibraryBooks,
  MdInventory,
  MdCalendarMonth,
  MdDirectionsBus,
  MdHotel,
  MdOutlineSupervisedUserCircle,
  MdBusiness,
  MdEmail,
  MdAssessment,
  MdAssignment,
  MdHowToReg,
  MdGavel,
  MdCloudDownload,
  MdStars,
  MdDateRange,
} from "react-icons/md";
import { PiStudentFill, PiExam } from "react-icons/pi";
import type { SidebarLink } from "./Sidebar";
import { link } from "fs";

type PermissionMap = Record<
  string,
  {
    [subModule: string]: string[];
  }[]
>;

function hasPermission(perm: PermissionMap, module: string, sub?: string): boolean {
  const modulePermissions = perm[module];
  if (!modulePermissions) return false;

  const modulesArray = Array.isArray(modulePermissions)
    ? modulePermissions
    : [modulePermissions];

  if (!sub) {
    return modulesArray.some((obj) =>
      Object.values(obj || {}).some(
        (actions) => Array.isArray(actions) && actions.length > 0
      )
    );
  }

  return modulesArray.some((obj) => {
    const actions = obj?.[sub];
    return Array.isArray(actions) && actions.length > 0;
  });
}


function hasProductAdminPermission(
  perm: PermissionMap,
  module: string,
  action: string = "VIEW"
): boolean {
  const modulePermissions = perm?.[module] as unknown;
  if (!modulePermissions || !Array.isArray(modulePermissions)) return false;

  const actions = modulePermissions.filter(
    (entry): entry is string => typeof entry === "string"
  );

  if (actions.length === 0) return false;

  const hasAction = actions.includes(action);
  return hasAction;
}


export function buildSidebarFromPermissions(
  permissions: PermissionMap,
  role: string,
  t: (key: string) => string
): SidebarLink[] {
  const links: SidebarLink[] = [];
  const dashboardAdmin = role === "IT Admin" || role === "Super Admin";
  const dashboardStaff = role === "Teacher" || role === "Receptionist" || role === "Librarian" || role === "Accountant";
  const studentModules = role === "Student" || role === "Parent";
  const productSuperAdminModules = role === "Product Super Admin";
  const productAdmin = role === "Product Admin";

  if (dashboardAdmin) {
    links.push({
      name: t("sidebar.Dashboard"),
      icon: <MdAssessment />,
      href: "/school-admin/dashboard/Admin",
    });
  }
  if (dashboardStaff) {
    links.push({
      name: t("sidebar.Dashboard"),
      icon: <MdAssessment />,
      href: "/school-admin/dashboard/Staff",
    });
  }
  if (productSuperAdminModules) {
    const productSuperAdminLinks = [
      // {
      //   name: "Dashboard",
      //   icon: <MdAssessment />,
      //   href: "/super-admin/dashboard",
      // },
      {
        name: t("sidebar.Business"),
        icon: <MdBusiness />,
        href: "/super-admin/business",
      },
      {
        name: t("sidebar.Admins"),
        icon: <MdAssignment />,
        href: "/super-admin/admins",
      }
    ]
    links.push(...productSuperAdminLinks);
  }
  if (studentModules) {
    const studentLinks = [
      {
        name: t("sidebar.Dashboard"),
        icon: <MdAssessment />,
        href: "/school-admin/dashboard/Student",
      },
      {
        name: t("sidebar.My Profile"),
        icon: <FaUserPlus />,
        href: "/school-admin/profile",
      },
      {
        name: t("sidebar.Fees"),
        icon: <MdAccountBalanceWallet />,
        href: "/school-admin/student/fees",
      },
      {
        name: t("sidebar.Class Timetable"),
        icon: <SlCalender />,
        href: "/school-admin/student/class-timetable",
      },
      {
        name: t("sidebar.Lesson Plan"),
        icon: <GrPlan />,
        href: "/school-admin/student/lesson-plan",
      },
      {
        name: t("sidebar.Syllabus Status"),
        icon: <MdTableRows />,
        href: "/school-admin/student/syllabus-status",
      },
      {
        name: t("sidebar.Homework"),
        icon: <MdLibraryBooks />,
        href: "/school-admin/homework/student-homework",
      },
      {
        name: t("sidebar.Apply Leave"),
        icon: <IoCheckbox />,
        href: "/school-admin/human-resource/apply-leave",
      },
      {
        name: t("sidebar.Visitor Book"),
        icon: <IoCheckbox />,
        href: "/school-admin/front-office/visitor-book",
      },
      {
        name: t("sidebar.Attendance"),
        icon: <MdDateRange />,
        href: "/school-admin/student/attendance"
      },
      {
        name: t("sidebar.Notice Board"),
        icon: <MdEmail />,
        href: "/school-admin/communicate/notice-board"
      },
      {
        name: t("sidebar.Teachers Reviews"),
        icon: <MdReviews />,
        href: "/school-admin/teacher-reviews"
      },
    ];
    links.push(...studentLinks);
  }

  if(productAdmin){
    const productAdminModules: Array<{ moduleKey: string; link: SidebarLink }> = [
      {
        moduleKey: "Business",
        link: {
          name: t("sidebar.Business"),
          icon: <MdBusiness />,
          href: "/super-admin/business",
        },
      },
      {
        moduleKey: "Product Admin",
        link: {
          name: t("sidebar.Admins"),
          icon: <MdAssignment />,
          href: "/super-admin/admins",
        },
      },
    ];

    productAdminModules.forEach(({ moduleKey, link }) => {
      if (hasProductAdminPermission(permissions, moduleKey)) {
        links.push(link);
      }
    });
  }

  if (hasPermission(permissions, "Front Office")) {
    const children = [
      {
        name: "Admission Enquiry",
        href: "/school-admin/front-office/admission-enquiry",
      },
      { name: "Visitor Book", href: "/school-admin/front-office/visitor-book" },
      { name: "Phone Call Log", href: "/school-admin/front-office/phone-call-log" },
      { name: "Postal Dispatch", href: "/school-admin/front-office/postal-dispatch" },
      { name: "Postal Receive", href: "/school-admin/front-office/postal-receive" },
      { name: "Complain", href: "/school-admin/front-office/complain" },
      { name: "Setup Front Office", href: "/school-admin/front-office/setup-front-office" },
    ].filter((c) => hasPermission(permissions, "Front Office", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Front Office"),
        icon: <MdOutlineSupervisedUserCircle />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Multi Branch")) {
    const children = [
      { name: "Overview", href: "/school-admin/multi-branch/overview" },
      { name: "Reports", href: "/school-admin/multi-branch/reports" },
      { name: "Setting", href: "/school-admin/multi-branch/setting" },
    ].filter((c) => hasPermission(permissions, "Multi Branch", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Multi Branch"),
        icon: <BsFillDiagram3Fill />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Student Information")) {
    const children = [
      {
        name: "Student Details",
        href: "/school-admin/student-information/student-details",
      },
      {
        name: "Student Admissions",
        href: "/school-admin/student-information/student-admissions",
      },
      {
        name: "Disabled Students",
        href: "/school-admin/student-information/disabled-students",
      },
      {
        name: "Multi Class Student",
        href: "/school-admin/student-information/multi-class-student",
      },
      {
        name: "Bulk Delete",
        href: "/school-admin/student-information/bulk-delete",
      },
      {
        name: "Student Categories",
        href: "/school-admin/student-information/student-categories",
      },
      {
        name: "Student House",
        href: "/school-admin/student-information/student-house",
      },
      {
        name: "Disable Reason",
        href: "/school-admin/student-information/disable-reason",
      },
    ].filter((c) => hasPermission(permissions, "Student Information", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Student Information"),
        icon: <PiStudentFill />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Academics")) {
    const children = [
      { name: "Sections", href: "/school-admin/academics/sections" },
      { name: "Class", href: "/school-admin/academics/classes" },
      { name: "Subjects", href: "/school-admin/academics/subjects" },
      { name: "Subject Group", href: "/school-admin/academics/subject-group" },
      {
        name: "Assign Class Teacher",
        href: "/school-admin/academics/assign-class-teacher",
      },
      {
        name: "Class Timetable",
        href: "/school-admin/academics/class-timetable",
      },
      {
        name: "Teachers Timetable",
        href: "/school-admin/academics/teacher-timetable",
      },
      {
        name: "Promote Students",
        href: "/school-admin/academics/promote-student",
      },
    ].filter((c) => hasPermission(permissions, "Academics", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Academics"),
        icon: <MdSchool />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Lesson Plan")) {
    const children = [
      { name: "Lesson", href: "/school-admin/lesson-plan/lesson" },
      { name: "Topic", href: "/school-admin/lesson-plan/topic" },
      {
        name: "Manage Syllabus Status",
        href: "/school-admin/lesson-plan/manage-syllabus-status",
      },
      {
        name: "Manage Lesson Plan",
        href: "/school-admin/lesson-plan/manage-lesson-plan",
      },
    ].filter((c) => hasPermission(permissions, "Lesson Plan", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Lesson Plan"),
        icon: <GrPlan />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Annual Calendar")) {
    const children = [
      {
        name: "Annual Calendar",
        href: "/school-admin/annual-calendar/annual-calendar",
      },
      {
        name: "Holiday Type",
        href: "/school-admin/annual-calendar/holiday-type",
      },
    ].filter((c) => hasPermission(permissions, "Annual Calendar", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Annual Calendar"),
        icon: <MdCalendarMonth />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Attendance")) {
    const children = [
      {
        name: "Student Attendance",
        href: "/school-admin/attendance/student-attendance",
      },
      { name: "Approve Leave", href: "/school-admin/attendance/approve-leave" },
      {
        name: "Attendance By Date",
        href: "/school-admin/attendance/attendance-by-date",
      },
    ].filter((c) => hasPermission(permissions, "Attendance", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Attendance"),
        icon: <MdHowToReg />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "QR Code Attendance")) {
    const children = [
      {
        name: "Student Attendance",
        href: "/school-admin/qr-code-attendance/attendance",
      },
      {
        name: "Setting",
        href: "/school-admin/qr-code-attendance/setting",
      },
    ].filter((c) => hasPermission(permissions, "QR Code Attendance", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.QR Code Attendance"),
        icon: <BsQrCode />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Homework")) {
    const children = [
      { name: "Add Homework", href: "/school-admin/homework/add-homework" },
      { name: "Daily Assignment", href: "/school-admin/homework/daily-assignment" },
    ].filter((c) => hasPermission(permissions, "Homework", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Homework"),
        icon: <MdLibraryBooks />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Download Center")) {
    const children = [
      { name: "Content Type", href: "/school-admin/download-center/content-type" },
      {
        name: "Content Share List",
        href: "/school-admin/download-center/content-share-list",
      },
      {
        name: "Upload/Share Content",
        href: "/school-admin/download-center/upload-share-content",
      },
      {
        name: "Video Tutorial",
        href: "/school-admin/download-center/video-tutorial",
      },
    ].filter((c) => hasPermission(permissions, "Download Center", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Download Center"),
        icon: <MdCloudDownload />,
        children,
      });
    }
  }

  if (!studentModules && hasPermission(permissions, "Examinations")) {
    const children = [
      { name: "Exam Group", href: "/school-admin/examination/exam-group" },
      { name: "Exam Type", href: "/school-admin/examination/exam-type" },
      {
        name: "Exam Schedule",
        href: "/school-admin/examination/exam-schedule",
      },
      { name: "Exam Result", href: "/school-admin/examination/exam-results" },
      {
        name: "Design Admit Card",
        href: "/school-admin/examination/design-admit-template",
      },
      {
        name: "Print Admit Card",
        href: "/school-admin/examination/print-admit-card",
      },
      {
        name: "Design Marksheet",
        href: "/school-admin/examination/design-marksheet-template",
      },
      {
        name: "Print Marksheet",
        href: "/school-admin/examination/print-marksheet",
      },
      { name: "Marks Grade", href: "/school-admin/examination/marks-grade" },
      {
        name: "Marks Divisions",
        href: "/school-admin/examination/marks-divisions",
      },
    ].filter((c) => hasPermission(permissions, "Examinations", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Examinations"),
        icon: <PiExam />,
        children,
      });
    }
  }

  if (studentModules) {
    const children = [
      {
        name: t("sidebar.Exam Schedule"),
        href: "/school-admin/examination/exam-schedules",
      },

      { name: t("sidebar.Exam Result"), href: "/school-admin/examination/exam-result" },
    ];

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Examinations"),
        icon: <PiExam />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Behaviour Records")) {
    const children = [
      {
        name: "Assign Incidents",
        href: "/school-admin/behaviour-records/assignIncidents",
      },
      {
        name: "Incident",
        href: "/school-admin/behaviour-records/incident",
      },
      {
        name: "Settings",
        href: "/school-admin/behaviour-records/settings",
      },
      {
        name: "Reports",
        href: "/school-admin/behaviour-records/reports",
      },
    ].filter((c) => hasPermission(permissions, "Behaviour Records", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));
    
    if (children.length > 0) {
      links.push({
        name: t("sidebar.Behaviour Records"),
        icon: <MdGavel />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Certificate")) {
    const children = [
      {
        name: "Student Certificate",
        href: "/school-admin/certificate/student-certificate",
      },
      {
        name: "Generate Certificate",
        href: "/school-admin/certificate/generate-student-certificate",
      },
      {
        name: "Student ID Card",
        href: "/school-admin/certificate/student-Id-card",
      },
      {
        name: "Generate Student ID Card",
        href: "/school-admin/certificate/generate-student-ID-card",
      },
      {
        name: "Staff ID Card",
        href: "/school-admin/certificate/staff-Id-card",
      },
      {
        name: "Generate Staff ID Card",
        href: "/school-admin/certificate/generate-staff-ID-card",
      },
    ].filter((c) => hasPermission(permissions, "Certificate", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Certificate"),
        icon: <FaRegNewspaper />,
        children,
      });
    }
  }

  if (dashboardAdmin) {
    const children = [
      { name: t("sidebar.Build CV"), href: "/school-admin/student-cv/build-cv" },
      { name: t("sidebar.Download CV"), href: "/school-admin/student-cv/download-cv" },
    ];

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Student CV"),
        icon: <FaRegNewspaper />,
        children,
      });
    }
  }

  if (!studentModules && hasPermission(permissions, "Library")) {
    const children = [
      { name: "Books", href: "/school-admin/library/book" },
      // { name: "Book Issued", href: "/school-admin/student/book-issue" },
      { name: "Book List", href: "/school-admin/library/book" },
      { name: "Issue - Return", href: "/school-admin/library/member" },
      { name: "Add Student", href: "/school-admin/library/student" },
      { name: "Add Staff Member", href: "/school-admin/library/teacher" },
    ].filter((c) => hasPermission(permissions, "Library", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Library"),
        icon: <MdLibraryBooks />,
        children,
      });
    }
  }

  if (studentModules) {
    const children = [
      { name: t("sidebar.Books"), href: "/school-admin/library/book" },
      { name: t("sidebar.Book Issued"), href: "/school-admin/library/book-issue" },
    ];

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Library"),
        icon: <MdLibraryBooks />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Inventory")) {
    const children = [
      { name: t("sidebar.Issue Item"), href: "/school-admin/inventory/issue-item" },
      {
        name: t("sidebar.Add Item Stock"),
        href: "/school-admin/inventory/add-item-stock",
      },
      { name: t("sidebar.Add Item"), href: "/school-admin/inventory/add-item" },
      { name: t("sidebar.Item Category"), href: "/school-admin/inventory/item-category" },
      { name: t("sidebar.Item Store"), href: "/school-admin/inventory/item-store" },
      { name: t("sidebar.Item Supplier"), href: "/school-admin/inventory/item-supplier" },
    ];

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Inventory"),
        icon: <MdInventory />,
        children,
      });
    }
  }


  if (!studentModules && hasPermission(permissions, "Transport")) {
    const children = [
      { name: "Fees Master", href: "/school-admin/transport/fees-master" },
      { name: "Pickup Point", href: "/school-admin/transport/pickup-point" },
      { name: "Vehicles", href: "/school-admin/transport/vehicles" },
      { name: "Assign Vehicles", href: "/school-admin/transport/assign-vehicles" },
      {
        name: "Route Pickup Point",
        href: "/school-admin/transport/route-pickup-point",
      },
      {
        name: "Student Transport Fees",
        href: "/school-admin/transport/student-transport-fees",
      },
    ].filter((c) => hasPermission(permissions, "Transport", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Transport"),
        icon: <MdDirectionsBus />,
        children,
      });
    }
  }

  if (studentModules) {
    const studentLinks = [
      {
        name: t("sidebar.Teachers Routes"),
        icon: <MdDirectionsBus />,
        href: "/user/transports/transport-routes"
      },
      {
        name: t("sidebar.Hostel Rooms"),
        icon: <MdHotel />,
        href: "/school-admin/student-hostels"
      }
    ]
    links.push(...studentLinks);
  }

  if (!studentModules && hasPermission(permissions, "Hostel")) {
    const children = [
      { name: "Hostel Rooms", href: "/school-admin/hostel-room" },
      { name: "Room Type", href: "/school-admin/room-type" },
      { name: "Hostel", href: "/school-admin/hostel" },
    ].filter((c) => hasPermission(permissions, "Hostel", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Hostel"),
        icon: <MdHotel />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Human Resource")) {
    const children = [
      {
        name: "Staff Directory",
        href: "/school-admin/human-resource/staff-directory",
      },
      {
        name: "Staff Attendance",
        href: "/school-admin/human-resource/staff-attendance",
      },
      { name: "Payroll", href: "/school-admin/human-resource/payroll" },
      {
        name: "Approve Leave Request",
        href: "/school-admin/human-resource/approve-leave-request",
      },
      { name: "Apply Leave", href: "/school-admin/human-resource/apply-leave" },
      { name: "Leave Types", href: "/school-admin/human-resource/leave-type" },
      {
        name: "Teachers Rating",
        href: "/school-admin/human-resource/teachers-rating",
      },
      { name: "Department", href: "/school-admin/human-resource/department" },
      { name: "Designation", href: "/school-admin/human-resource/designation" },
      {
        name: "Disabled Staff",
        href: "/school-admin/human-resource/disabled-staff",
      },
    ].filter((c) => hasPermission(permissions, "Human Resource", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Human Resource"),
        icon: <BsFillDiagram3Fill />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Fees Collection")) {
    const children = [
      { name: "Fees Type", href: "/school-admin/fees-details/fees-type" },
      { name: "Fees Group", href: "/school-admin/fees-details/fees-group" },
      { name: "Fees Master", href: "/school-admin/fees-details/fees-master" },
      {
        name: "Fees Discount",
        href: "/school-admin/fees-details/fees-discount",
      },
      {
        name: "Offline Bank Payments",
        href: "/school-admin/fees-details/offline-bank-payments",
      },
      {
        name: "Search Fees Payment",
        href: "/school-admin/fees-details/search-fees-payment",
      },
      {
        name: "Search Due Fees",
        href: "/school-admin/fees-details/search-due-fees",
      },
      {
        name: "Fees Carry Forward",
        href: "/school-admin/fees-details/fees-carry-forward",
      },
      { name: "Quick Fees", href: "/school-admin/fees-details/quick-fees" },
      {
        name: "Fees Reminder",
        href: "/school-admin/fees-details/fees-reminder",
      },
      { name: "Collect Fees", href: "/school-admin/fees-details/collect-fees" },
    ].filter((c) => hasPermission(permissions, "Fees Collection", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Fees Collection"),
        icon: <MdAccountBalanceWallet />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Income")) {
    const children = [
      { name: "Add Income", href: "/school-admin/income/add-income" },
      { name: "Income Head", href: "/school-admin/income/income-head" },
    ].filter((c) => hasPermission(permissions, "Income", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Income"),
        icon: <MdAccountBalanceWallet />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Expense")) {
    const children = [
      { name: "Add Expense", href: "/school-admin/expenses/add-expense" },
      { name: "Expense Head", href: "/school-admin/expenses/expense-head" },
    ].filter((c) => hasPermission(permissions, "Expense", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Expense"),
        icon: <MdAccountBalanceWallet />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Communicate")) {
    const children = [
      {
        name: "Notice Board",
        href: "/school-admin/communicate/notice-board",
      },
      { name: "Send Email", href: "/school-admin/communicate/send-email" },
      { name: "Email Log", href: "/school-admin/communicate/email-sms-log" },
      {
        name: "Schedule Email Log",
        href: "/school-admin/communicate/schedule-email-sms-log",
      },
      {
        name: "Email Template",
        href: "/school-admin/communicate/email-template",
      },
    ].filter((c) => hasPermission(permissions, "Communicate", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Communicate"),
        icon: <TbSpeakerphone />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Alumni")) {
    const children = [
      { name: "Manage Alumni", href: "/school-admin/alumni/manage-alumni" },
      { name: "Events", href: "/school-admin/alumni/events" },
    ].filter((c) => hasPermission(permissions, "Alumni", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Alumni"),
        icon: <PiPersonSimpleCircleFill />,
        children,
      });
    }
  }

  if (hasPermission(permissions, "Reports")) {
    const children = [
      {
        name: "Student Information",
        href: "/school-admin/reports/student-information",
      },
      { name: "Finance", href: "/school-admin/reports/finance" },
      { name: "Attendance", href: "/school-admin/reports/attendance" },
      {
        name: "Examinations",
        href: "/school-admin/reports/examinations",
      },
      {
        name: "Lesson Plan",
        href: "/school-admin/reports/lesson-plan",
      },
      {
        name: "Human Resource",
        href: "/school-admin/reports/human-resource",
      },
      { name: "Homework", href: "/school-admin/reports/homework" },
      { name: "Library", href: "/school-admin/reports/library" },
      { name: "Inventory", href: "/school-admin/reports/inventory" },
      { name: "Transport", href: "/school-admin/reports/transport" },
      { name: "Hostel", href: "/school-admin/reports/hostel" },
      { name: "Alumni", href: "/school-admin/reports/alumni" },
      { name: "User Log", href: "/school-admin/reports/user-log" },
      {
        name: "Audit Trail Report",
        href: "/school-admin/reports/audit-trail-report",
      },
    ].filter((c) => hasPermission(permissions, "Reports", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.Reports"),
        icon: <BsGraphUpArrow />,
        children,
      });
    }
  }

  // if (hasPermission(permissions, "Front CMS")) {
  //   const children = [
  //     { name: "Event", href: "/school-admin/frontCMS/event" },
  //     { name: "Gallery", href: "/school-admin/frontCMS/gallery" },
  //     { name: "News", href: "/school-admin/frontCMS/news" },
  //     { name: "Media Manager", href: "/school-admin/frontCMS/mediaManager" },
  //     { name: "Pages", href: "/school-admin/frontCMS/pages" },
  //     { name: "Menus", href: "/school-admin/frontCMS/menus" },
  //     { name: "Banner Images", href: "/school-admin/frontCMS/banner-images" },
  //   ].filter((c) => hasPermission(permissions, "Front CMS", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

  //   if (children.length > 0) {
  //     links.push({
  //       name: "Front CMS",
  //       icon: <MdStars />,
  //       children,
  //     });
  //   }
  // }

  if (hasPermission(permissions, "System Settings")) {
    const children = [
      {
        name: "General Settings",
        href: "/school-admin/system-settings/general-settings",
      },
      {
        name: "Attendance Settings",
        href: "/school-admin/system-settings/attendance-settings",
      },
      {
        name: "Session Settings",
        href: "/school-admin/system-settings/session-settings",
      },
      {
        name: "Notifications Settings",
        href: "/school-admin/system-settings/notification-settings",
      },
      {
        name: "Thermal Print",
        href: "/school-admin/system-settings/thermal-print",
      },
      {
        name: "Print Header Footer",
        href: "/school-admin/system-settings/print-header-footer",
      },
      // {
      //   name: "Front CMS Setting",
      //   href: "/school-admin/system-settings/front-cms-settings",
      // },
      {
        name: "Roles & Permission",
        href: "/school-admin/system-settings/roles-permission",
      },
      {
        name: "Users",
        href: "/school-admin/system-settings/users",
      },
    ].filter((c) => hasPermission(permissions, "System Settings", c.name)).map(c => ({ ...c, name: t(`sidebar.${c.name}`) }));

    if (children.length > 0) {
      links.push({
        name: t("sidebar.System Settings"),
        icon: <IoSettings />,
        children,
      });
    }
  }

  return links;
}