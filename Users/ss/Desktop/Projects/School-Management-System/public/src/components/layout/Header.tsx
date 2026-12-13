"use client";
import type { FC } from "react";
import { useEffect, useState, useRef } from "react"; 
import { useRouter } from "next/navigation";
import { HiMenu } from "react-icons/hi";
import { cn } from "@/lib/utils";
import http from "@/shared/services/http";
import { MdOutlineSwapHoriz, MdEvent, MdChecklist } from "react-icons/md";
import BranchSwitcherModal from "@/shared/components/school-admin/multi-branch/setting/BranchSwitcherModal";
import ParentStudentSwitcherModal from "@/shared/components/school-admin/parent-student-switcher/ParentStudentSwitcherModal";
import { Tooltip } from "@mui/material";
import { useTenantStore } from "@/lib/store/tenantStore";
import { useAuth } from "@/lib/context/AuthContext";
import { fetchTodos, updateTodo } from "@/lib/api/calendar/calendar";
import Toast from "../ui/Toast";
import toast from "react-hot-toast";
import "flag-icons/css/flag-icons.min.css";
import "../../i18n";
import { useTranslation } from "react-i18next";
import { Person, Lock, Logout, AccountCircle } from "@mui/icons-material";
import { Tenant } from "@/lib/store/tenantStore";
import ClassSectionSwitcherModal from "@/shared/components/school-admin/student/ClassSectionSwitcherModal";

interface Todo {
  id: number;
  title: string;
  task_date?: any;
  is_completed: boolean;
}

interface HeaderProps {
  className?: string;
  isViewMode?: boolean;
  businessName?: string;
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}

const Header: FC<HeaderProps> = ({ className, isSidebarOpen, toggleSidebar }) => {
  const { t, i18n } = useTranslation();
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [isBranchSwitcherOpen, setIsBranchSwitcherOpen] = useState(false);
  const [isParentSwitcherOpen, setIsParentSwitcherOpen] = useState(false);
  const [isClassSwitcherOpen, setIsClassSwitcherOpen] = useState(false);
  const [isParent, setIsParent] = useState(false);
  const [isStudent,setIsStudent]=useState(false);
  const [taskCount, setTaskCount] = useState(0);
  const [isTaskDropdownOpen, setIsTaskDropdownOpen] = useState(false);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const pageSize = 1000;
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const router = useRouter();
  const { switchBranch } = useTenantStore();
  const { user } = useAuth();

  // Refs for language dropdown click-outside detection
  const langBtnRef = useRef<HTMLButtonElement>(null);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Close language dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        isLangDropdownOpen &&
        langBtnRef.current &&
        langDropdownRef.current &&
        !langBtnRef.current.contains(e.target as Node) &&
        !langDropdownRef.current.contains(e.target as Node)
      ) {
        setIsLangDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isLangDropdownOpen]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const today = new Date();
        const formattedDate = today.toISOString().split("T")[0];
        const domain = [
          ["created_on", ">=", formattedDate],
          ["is_completed", "=", false]
        ];
        const response = await fetchTodos(domain, 0, pageSize);
        const fetchedTodos = response.result || [];
        setTodos(fetchedTodos);
        setTaskCount(response.count || 0);
      } catch (error) {
        setTaskCount(0);
        setTodos([]);
      }
    };

    loadTasks();

    const handler = () => loadTasks();
    window.addEventListener("tasksUpdated", handler);

    return () => window.removeEventListener("tasksUpdated", handler);
  }, []);
  const checkStudentStatus = () => {

  const productRole = localStorage.getItem("productRole");
  if (productRole && productRole.toLowerCase().includes("student")) {
    setIsStudent(true);
  }

  if (user) {
    const userAny = user as any;

    if (userAny.user_type === "SCHOOL_STUDENT") {
      setIsStudent(true);
    }
   
  }

  try {
    const userRaw = localStorage.getItem("user");
    if (userRaw) {
      const storedUser = JSON.parse(userRaw);
      if (storedUser.user_type === "SCHOOL_STUDENT") {
        setIsStudent(true);
      }
     
     
    }
  } catch (e) {
    console.error("checkStudentStatus: Parse error =", e);
  }

};
const checkParentStatus = () => {
      const productRole = localStorage.getItem("productRole");
      if (productRole && productRole.toLowerCase().includes("parent")) {
        setIsParent(true);
        return;
      }

      if (user) {
        const userAny = user as any;
        if (userAny.user_type === "SCHOOL_PARENT" || userAny.parent || userAny["parent."]) {
          setIsParent(true);
          return;
        }
      }

      try {
        const userRaw = localStorage.getItem("user");
        if (userRaw) {
          const storedUser = JSON.parse(userRaw);
          if (storedUser.user_type === "SCHOOL_PARENT" || storedUser.parent || storedUser["parent."]) {
            setIsParent(true);
          }
        }
      } catch {
      }
    };
 useEffect(() => {
  if (!user) {
    setIsParent(false);
    setIsStudent(false);
    return;
  }
  setIsParent(false);
  setIsStudent(false);
  checkParentStatus();
  checkStudentStatus();
}, [user]);




  useEffect(() => {
    async function fetchUserDetails() {
      if (typeof window === "undefined") return;

      const storedEmail = localStorage.getItem("userEmail");
      const storedRole = localStorage.getItem("productRole");

      if (storedEmail && storedRole) {
        setUserEmail(storedEmail);
        setUserRole(storedRole);
        return; 
      }

      const userId = localStorage.getItem("userId");
      if (!userId) {
        setUserEmail(storedEmail || "");
        setUserRole(storedRole || "");
        return;
      }

      try {
        const body = {
          jsonrpc: "2.0",
          method: "model.res.user.read",
          id: 3,
          params: [
            [Number(userId)],
            [
              "id",
              "name",
              "email",
              "login",
              "user_type",
              "role.name",
              "staff"
            ],
            {}
          ]
        };
        const {
          data: { data: res }
        } = await http.post("/", body);
        const user = Array.isArray(res) && res.length > 0 ? res[0] : null;
        if (user) {
          const email = user.email || user.login || "";
          const role = user.role?.name || "";
          setUserEmail(email);
          setUserRole(role);
          if (email) localStorage.setItem("userEmail", email);
          if (role) localStorage.setItem("productRole", role);
        } else {
          setUserEmail(storedEmail || "");
          setUserRole(storedRole || "");
        }
      } catch (error) {
        setUserEmail(storedEmail || "");
        setUserRole(storedRole || "");
      }
    }
    fetchUserDetails();
  }, []);

  useEffect(() => {
    const storedLang = localStorage.getItem("language");
    if (storedLang === "fr" || storedLang === "en") {
      setLanguage(storedLang);
      i18n.changeLanguage(storedLang);
    }
  }, [i18n]);

  const handleToggleTaskCompletion = async (todoId: number) => {
    try {
      setUpdatingId(todoId);
      await updateTodo(todoId, { is_completed: true });

      setTodos((prev) => prev.filter((t) => t.id !== todoId));
      setTaskCount((prev) => Math.max(prev - 1, 0));
      toast.custom((t) => (
        <Toast type="success" message="Task marked as complete" onClose={() => toast.dismiss(t.id)}></Toast>
      ));

      window.dispatchEvent(new CustomEvent("tasksUpdated"));
    } catch (error) {
      console.error("Failed to mark task complete", error);
    } finally {
      setUpdatingId(null);
    }
  };

  const role = localStorage.getItem("productRole");
  let displayRole = role;
  if (role === "Product Super Admin") displayRole = "Super Admin";
  else if (role === "Product Admin") displayRole = "Admin";
  const schoolName = localStorage.getItem("schoolName");

  const handleProfileClick = () => {
    router.push("/school-admin/profile");
    setIsDropdownOpen(false);
  };

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);
  const toggleTaskDropdown = () => setIsTaskDropdownOpen(!isTaskDropdownOpen);

  const handleTaskClick = (todo: Todo) => {
    router.push("/school-admin/calendar-todo");
    setIsTaskDropdownOpen(false);
  };

  const handleViewAllTasks = () => {
    router.push("/school-admin/calendar-todo");
    setIsTaskDropdownOpen(false);
  };

  const handleClassSwitcherClick = () => {
    setIsClassSwitcherOpen(true);
  };
  const handleClassSwitcherClose = () => setIsClassSwitcherOpen(false);

  const handleBranchSwitcherClick = () => {
    setIsBranchSwitcherOpen(true);
    setIsDropdownOpen(false);
  };

  const handleBranchSwitch = async (branch: Tenant) => {
    switchBranch(branch);
    window.location.reload();
  };
const handleClassSwitch = (classSection:any) => {


  window.dispatchEvent(
    new CustomEvent("classSectionSwitched", {
      detail: { classSectionId: classSection.id, classSectionName: `${classSection.name} (${classSection.section})` }
    })
  );

  setIsClassSwitcherOpen(false);

 
};
  const handleBranchSwitcherClose = () => setIsBranchSwitcherOpen(false);
  const handleParentSwitcherClick = () => {
    setIsParentSwitcherOpen(true);
    setIsDropdownOpen(false);
  };
  const handleParentSwitcherClose = () => setIsParentSwitcherOpen(false);
  const handleStudentSwitch = (studentId: number) => {};

  const allowedRoles = ["IT Admin", "Teacher", "Accountant", "Librarian", "Receptionist"];

  const handleLanguageSelect = (lang: "en" | "fr") => {
    setLanguage(lang);
    localStorage.setItem("language", lang);
    i18n.changeLanguage(lang);
    setIsLangDropdownOpen(false);
  };

  return (
    <header className={cn("flex items-center justify-between h-16 px-4 bg-white", className)}>
      <div className="flex items-center space-x-4">
        <button onClick={toggleSidebar} className="text-gray-700 hover:text-indigo-800 focus:outline-none">
          <HiMenu size={24} />
        </button>
        {role !== "Product Super Admin" && role !== "Product Admin" && schoolName && (
          <span className="text-xl font-bold text-gray-900">{schoolName}</span>
        )}
      </div>

      <div className="flex items-center space-x-4">
        {/* Language Dropdown */}
        <div className="relative">
          <button
            ref={langBtnRef}
            onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white hover:bg-gray-50 focus:outline-none"
          >
            <span className={`fi ${language === "en" ? "fi-us" : "fi-fr"}`}></span>
            <span className="font-medium uppercase">{language}</span>
            <svg
              className="w-4 h-4 ml-1 text-gray-500"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isLangDropdownOpen && (
            <div
              ref={langDropdownRef}
              className="absolute right-0 mt-2 w-28 bg-white border border-gray-200 rounded-lg shadow-lg py-2 z-50"
            >
              <button
                onClick={() => handleLanguageSelect("en")}
                className={`flex items-center gap-2 w-full px-3 py-1.5 text-sm rounded-md ${
                  language === "en" ? "bg-[#4E99AD] text-white" : "hover:bg-gray-100 text-gray-800"
                }`}
              >
                <span className="fi fi-us"></span>
                <span>EN</span>
              </button>

              <button
                onClick={() => handleLanguageSelect("fr")}
                className={`flex items-center gap-2 w-full px-3 py-1.5 text-sm rounded-md ${
                  language === "fr" ? "bg-[#4E99AD] text-white" : "hover:bg-gray-100 text-gray-800"
                }`}
              >
                <span className="fi fi-fr"></span>
                <span>FR</span>
              </button>
            </div>
          )}
        </div>
        {/* Branch Switcher Button - Only for Super Admin */}
        {role === "Super Admin" && (
          <Tooltip title="Switch Branch">
            <button
              onClick={handleBranchSwitcherClick}
              className="flex items-center p-2 rounded-md hover:bg-gray-100 focus:outline-none"
            >
              <MdOutlineSwapHoriz size={24} className="text-gray-600" />
            </button>
          </Tooltip>
        )}

        {/* Parent Student Switcher */}
        {isParent && (
          <Tooltip title="Switch Student">
            <button
              onClick={handleParentSwitcherClick}
              className="flex items-center p-2 rounded-md hover:bg-gray-100 focus:outline-none"
            >
              <MdOutlineSwapHoriz size={24} className="text-gray-600" />
            </button>
          </Tooltip>
        )}

        {isStudent  &&
        ( <Tooltip title="Switch Class-section">
    <button
      onClick={handleClassSwitcherClick}
      className="flex items-center p-2 rounded-md hover:bg-gray-100 focus:outline-none"
    >
      <MdOutlineSwapHoriz size={24} className="text-gray-600" />
    
    </button>
  </Tooltip>)
        }

        {/* Calendar Button */}
        <Tooltip title="Calendar">
          <button
            onClick={() => router.push("/school-admin/calendar-todo")}
            className="p-2 rounded-md hover:bg-gray-100 focus:outline-none"
          >
            <MdEvent size={24} className="text-gray-600" />
          </button>
        </Tooltip>

        {/* To-Do Dropdown */}
        <div className="relative">
          <Tooltip title="Task">
            <button
              onClick={toggleTaskDropdown}
              className="relative p-2 rounded-md hover:bg-gray-100 focus:outline-none"
            >
              <MdChecklist size={24} className="text-gray-600" />
              {taskCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-xs font-bold text-white bg-red-600 rounded-full">
                  {taskCount}
                </span>
              )}
            </button>
          </Tooltip>

          {isTaskDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-84 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-64 overflow-y-auto">
              <div className="p-2 border-b border-gray-200">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-900">
                    Today You have {taskCount} pending task{taskCount !== 1 ? "s" : ""}
                  </span>
                  <div className="border-gray-200">
                    <button
                      onClick={handleViewAllTasks}
                      className="w-full flex items-center justify-center py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                    >
                      <span>View All</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto">
                {todos.length > 0 ? (
                  todos.slice(0, 5).map((todo) => (
                    <div
                      key={todo.id}
                      onClick={() => handleTaskClick(todo)}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={todo.is_completed}
                          disabled={updatingId === todo.id}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleTaskCompletion(todo.id);
                          }}
                          className={`w-4 h-4 text-[#4E99AD] border-gray-300 rounded focus:ring-[#4E99AD] cursor-pointer ${
                            updatingId === todo.id ? "opacity-50" : ""
                          }`}
                        />
                        <span className="text-sm font-medium text-gray-900">{todo.title}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-gray-500">No pending tasks</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={toggleDropdown} className="flex items-center p-2 rounded-full focus:outline-none">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="User Avatar" className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
                <Person fontSize="small" />
              </div>
            )}
          </button>

          {isDropdownOpen && allowedRoles.includes(role || "") && (
            <div className="absolute right-0 top-full mt-3 w-68 bg-white rounded-md shadow-lg border border-gray-200 z-50">
              <div className="absolute -top-2 right-4 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-200"></div>

              <div className="flex items-start gap-4 p-4 bg-white">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="User Avatar" className="w-20 h-20 rounded-sm object-cover" />
                ) : (
                  <div className="w-20 h-20 rounded-sm bg-gray-200 flex items-center justify-center text-gray-600">
                    <Person fontSize="medium" />
                  </div>
                )}

                <div className="flex flex-col justify-start">
                  <span className="capitalize text-base font-semibold text-gray-900">
                    {userEmail?.split("@")[0] || "User Name"}
                  </span>
                  {displayRole && <span className="text-sm text-gray-500">{displayRole}</span>}
                </div>
              </div>

              <div className="px-4">
                <hr className="border-t border-gray-200" />
              </div>

              <div className="flex justify-around items-center py-3 text-gray-700">
                <button onClick={handleProfileClick} className="flex gap-1 items-center text-sm hover:text-[#003dbf]">
                  <AccountCircle fontSize="small" />
                  <span>Profile</span>
                </button>

                <button
                  onClick={() => router.push("/change-password")}
                  className="flex gap-1 items-center text-sm hover:text-[#003dbf]"
                >
                  <Lock fontSize="small" />
                  <span>Password</span>
                </button>

                <button
                  onClick={() => {
                    localStorage.clear();
                    router.push("/login");
                  }}
                  className="flex gap-1 items-center text-sm hover:text-[#003dbf]"
                >
                  <Logout fontSize="small" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <BranchSwitcherModal
        isOpen={isBranchSwitcherOpen}
        onClose={() => setIsBranchSwitcherOpen(false)}
        onBranchSwitch={handleBranchSwitch}
      />
      <ParentStudentSwitcherModal
        isOpen={isParentSwitcherOpen}
        onClose={() => setIsParentSwitcherOpen(false)}
        onStudentSwitch={handleStudentSwitch}
      />
      <ClassSectionSwitcherModal
        isOpen={isClassSwitcherOpen}
        onClose={handleClassSwitcherClose}
        onClassSwitch={handleClassSwitch}
      />
      {isTaskDropdownOpen && <div className="fixed inset-0 z-40" onClick={() => setIsTaskDropdownOpen(false)} />}
    </header>
  );
};

export default Header;
