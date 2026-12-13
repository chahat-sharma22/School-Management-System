"use client";
import React, { useEffect, useState, useRef } from "react";
import { FiChevronsRight } from "react-icons/fi";
import { HiChevronRight, HiChevronDown } from "react-icons/hi";
import { MdModeEditOutline } from "react-icons/md";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { useSelectedLayoutSegment, useRouter, usePathname } from "next/navigation";
import { getSidebarLinksByRole } from "@/components/layout/sidebar/sidebarUtils";
import { BsFillGrid3X3GapFill } from "react-icons/bs";
import { Modal } from "@/components/ui/Modal";
import { QuickLink } from "@/components/ui/QuickLink";
import { triggerLayoutChange } from "@/shared/hooks/useResolution";
import { FiLogOut } from "react-icons/fi";
import { trytonApiCall } from "@/lib/utils";

// Remove Role type — we no longer use roles
export type SidebarLink = {
  name: string;
  href?: string;
  icon?: React.ReactNode;
  children?: {
    name: string;
    href: string;
  }[];
};

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
  isViewMode?: boolean;
}

export default function Sidebar({ isOpen, toggleSidebar, isViewMode = false }: SidebarProps): React.ReactNode {
  const { t } = useTranslation();
  const [links, setLinks] = useState<SidebarLink[]>([]);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [logoutModal, setLogoutModal] = useState(false);
  const [quickLinksModal, setQuickLinksModal] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [currentSessionLabel, setCurrentSessionLabel] = useState<string>("No Session");
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [sessionOptions, setSessionOptions] = useState<Array<{ id: number; name: string }>>([]);
  const [sessionSelectId, setSessionSelectId] = useState<string>("");
  const fetchAndMapSessionRef = useRef<(() => Promise<void>) | null>(null);
  const fetchSessionOptionsRef = useRef<(() => Promise<void>) | null>(null);
  const isFetchingSessionsRef = useRef<boolean>(false);
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const pathname = usePathname();
  const asideRef = useRef<HTMLElement | null>(null);

  // Fire layout change on width transition end
  useEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const onTransitionEnd = (e: TransitionEvent): void => {
      if (e.propertyName === "width") triggerLayoutChange();
    };
    el.addEventListener("transitionend", onTransitionEnd);
    return () => el.removeEventListener("transitionend", onTransitionEnd);
  }, []);

  const toggleExpand = (menuName: string): void => {
    setExpandedMenus((prev) => (prev.includes(menuName) ? [] : [menuName]));
  };

  const handleLogout = async (): Promise<void> => {
    try {
      localStorage.clear();
      setLogoutModal(false);
      router.push("/login");
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  // Load sidebar links from permissions
  useEffect(() => {
    const fetchLinks = async (): Promise<void> => {
      try {
        const sidebarLinks = await getSidebarLinksByRole("", t); // role not needed
        setLinks(sidebarLinks);
      } catch (err) {
        console.error("Failed to load sidebar:", err);
      }
    };
    fetchLinks();
  }, [t]);

  // Fetch and map current session for display with validation and retry
  useEffect(() => {
    // Function to fetch session options for dropdown (moved inside useEffect to avoid recreation)
    const fetchSessionOptions = async (): Promise<void> => {
      // Prevent duplicate calls
      if (isFetchingSessionsRef.current) return;
      
      isFetchingSessionsRef.current = true;
      try {
        const maxRetries = 3;
        const baseDelay = 1000;
        let res: any = null;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          try {
            res = await trytonApiCall({
              jsonrpc: "2.0",
              method: "model.school.academic.year.search_read",
              id: 2,
              params: [[], 0, null, [["id", "desc"]], ["id", "name", "session"], {}]
            });
            break;
          } catch (error) {
            if (attempt === maxRetries) throw error;
            const delay = baseDelay * Math.pow(2, attempt);
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }
        if (Array.isArray(res)) {
          setSessionOptions(res.map((s: any) => ({ id: s.id, name: s.session || s.name })));
          const currentSessionId = localStorage.getItem("selectedSessionId") || localStorage.getItem("currentSessionId");
          if (currentSessionId) setSessionSelectId(currentSessionId);
        }
      } catch {
        setSessionOptions([]);
      } finally {
        isFetchingSessionsRef.current = false;
      }
    };
    const fetchAndMapSession = async (): Promise<void> => {
      try {
        const selectedSessionId = localStorage.getItem("selectedSessionId");
        const currentSessionId = localStorage.getItem("currentSessionId");
        let sessionId = selectedSessionId || currentSessionId;

        if (!sessionId) {
          setCurrentSessionLabel("No Session");
          return;
        }

        let response: any = null;
        const maxRetries = 3;
        const baseDelay = 1000;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          try {
            response = await trytonApiCall({
              jsonrpc: "2.0",
              method: "model.school.academic.year.search_read",
              id: 1,
              params: [[], 0, null, null, ["id", "name", "start_date", "end_date", "session"], {}]
            });
            break;
          } catch (err) {
            if (attempt === maxRetries) throw err;
            const delay = baseDelay * Math.pow(2, attempt);
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }

        if (Array.isArray(response) && response.length > 0) {
          if (selectedSessionId) {
            const sessionExists = response.some((s: any) => String(s.id) === selectedSessionId);
            if (!sessionExists) {
              localStorage.removeItem("selectedSessionId");
              sessionId = localStorage.getItem("currentSessionId") || null;
              if (!sessionId) {
                setCurrentSessionLabel("No Session");
                return;
              }
            }
          }

          const found = response.find((s: any) => String(s.id) === sessionId);
          if (found && (found.session || found.name)) {
            setCurrentSessionLabel(found.session || found.name);
          } else {
            setCurrentSessionLabel("No Session");
          }
        } else {
          setCurrentSessionLabel("No Session");
        }
      } catch (error) {
        setCurrentSessionLabel("No Session");
      }
    };

    fetchAndMapSessionRef.current = fetchAndMapSession;
    fetchSessionOptionsRef.current = fetchSessionOptions;
    fetchAndMapSession();

    const handleStorageChange = (e: StorageEvent): void => {
      if (e.key === "selectedSessionId" || e.key === "currentSessionId") {
        fetchAndMapSessionRef.current?.();
      }
    };

    // Listen for session creation events to refresh options
    const handleSessionCreated = (): void => {
      fetchSessionOptionsRef.current?.();
      fetchAndMapSessionRef.current?.();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("sessionCreated", handleSessionCreated as EventListener);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("sessionCreated", handleSessionCreated as EventListener);
    };
  }, []);

  const sidebarOpen = isOpen;
  let role;
  try{
  role = localStorage.getItem("productRole")
  } catch{
    console.warn("No role found in localstorage");
  }

  return (
    <aside
      ref={asideRef as any}
      className={`bg-white py-4 flex flex-col h-screen transition-all duration-300 ease-in-out overflow-hidden ${sidebarOpen ? "w-64" : "w-16"}`}
      onMouseEnter={() => !isOpen && setIsHovered(true)}
      onMouseLeave={() => !isOpen && setIsHovered(false)}
    >
      {/* Header */}
      <div className="h-12 relative group">
        {sidebarOpen ? (
          <div className="flex items-center justify-between w-full px-4">
            <div className="flex items-center transition-transform duration-300 ease-in-out group-hover:scale-110">
              <Image
                className="ml-2 transition-all duration-300 ease-in-out"
                src="/App-logo2.png"
                alt="App Logo"
                width={36}
                height={36}
                priority
              />
              <span className="ml-5 text-xl font-bold text-gray-700 transition-all duration-300 group-hover:text-[#4E99AD]">
                School
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center absolute left-0 right-0">
            <Image src="/App-logo2.png" alt="App Logo" width={36} height={36} priority />
          </div>
        )}
      </div>

      {/* Session + Quick Links */}
      {role !== "Product Super Admin" && role !== "Product Admin" && (
      <div className="relative mb-2">
        <div
          className={`flex flex-col w-full transition-all duration-300 ${sidebarOpen ? "px-0" : "items-center"}`}
          style={{
            boxShadow: `
      inset 2px 2px 6px -2px rgba(0, 0, 0, 0.2),
      0 2px 4px -2px rgba(0, 0, 0, 0.2)
    `
          }}
        >
          {sidebarOpen ? (
            <>
              <div className="flex items-center justify-between px-4 h-6 mt-2">
                <span className="text-sm text-gray-700">{`Current Session: ${currentSessionLabel}`}</span>
                <button
                  onClick={() => setSessionModalOpen(true)}
                  className="text-gray-700 hover:text-[#4E99AD] focus:outline-none"
                >
                  <MdModeEditOutline size={16} />
                </button>
              </div>
              <div className="flex items-center justify-between px-4 h-8 mb-2">
                <span className="text-sm text-gray-700">Quick Links</span>
                <button
                  onClick={() => setQuickLinksModal(true)}
                  className="text-gray-700 hover:text-[#4E99AD] focus:outline-none"
                >
                  <BsFillGrid3X3GapFill size={16} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 py-3 ">
              <button
                onClick={() => setSessionModalOpen(true)}
                className="text-gray-700 hover:text-indigo-800 focus:outline-none"
              >
                <MdModeEditOutline size={18} />
              </button>
              <button
                onClick={() => setQuickLinksModal(true)}
                className="text-gray-700 hover:text-indigo-800 focus:outline-none"
              >
                <BsFillGrid3X3GapFill size={18} />
              </button>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav className={`flex-1 overflow-y-auto ${!sidebarOpen ? "" : ""}`}>
        <div className="flex flex-col gap-1 text-sm text-gray-700 pr-2">
          {links.length === 0 ? (
            <div className="flex flex-row gap-2 ml-8">
              <div className="flex flex-col gap-6">
                <div className="animate-pulse bg-gray-200 w-36 h-3 rounded-lg" />
                <div className="animate-pulse bg-gray-200 w-36 h-2 rounded-lg" />
                <div className="animate-pulse bg-gray-200 w-36 h-2 rounded-lg" />
              </div>
            </div>
          ) : (
            links.map((item: SidebarLink) => {
              const hasChildren = !!item.children;
              const isExpanded = expandedMenus.includes(item.name);

              const isActive =
                pathname === item.href ||
                (hasChildren && item.children?.some((child) => pathname.startsWith(child.href)));

              return (
                <div key={item.name}>
                  <button
                    onClick={() => (hasChildren ? toggleExpand(item.name) : router.push(item.href || "#"))}
                    className={`cursor-pointer flex items-center gap-3 py-2 w-full text-left text-sm rounded-r-xl transition-all duration-300
    ${isActive ? "bg-[#4E99AD]/10 text-[#4E99AD]" : "text-gray-700 hover:bg-gray-100"}
    ${!sidebarOpen ? "justify-center" : "justify-start px-3"}
  `}
                    title={!sidebarOpen ? item.name : undefined}
                  >
                    <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-xl">{item.icon}</div>

                    {sidebarOpen ? <span className="whitespace-nowrap overflow-hidden">{item.name}</span> : null}

                    {hasChildren && sidebarOpen && (
                      <span className="ml-auto">
                        {isExpanded ? <HiChevronDown size={18} /> : <HiChevronRight size={18} />}
                      </span>
                    )}
                  </button>

                  {hasChildren && isExpanded && sidebarOpen && (
                    <div className="ml-8 mt-1 flex flex-col gap-1">
                      {item.children?.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className={`block px-3 py-2 rounded-lg ${
                            pathname === child.href ? "bg-[#4E99AD]/10 text-[#4E99AD]" : "hover:bg-gray-100"
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <FiChevronsRight />
                            {child.name}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t mt-4">
        {sidebarOpen ? (
          <button
            onClick={() => setLogoutModal(true)}
            className="cursor-pointer w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition"
          >
            <FiLogOut size={18} />
            <span>Logout</span>
          </button>
        ) : (
          <button
            onClick={() => setLogoutModal(true)}
            className="cursor-pointer flex items-center justify-center w-10 h-10 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 mx-auto transition"
            title="Logout"
          >
            <FiLogOut size={20} />
          </button>
        )}

        {/* Logout Confirmation Modal */}
        <Modal isOpen={logoutModal} onClose={() => setLogoutModal(false)} title="Logout" size="sm">
          <div className="py-4">
            <p className="text-gray-800 text-base mb-6 ml-6">Are you sure you want to logout?</p>
            <div className="flex gap-4 justify-center">
              <button
                className="px-4 py-2 rounded bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200"
                onClick={() => setLogoutModal(false)}
              >
                Cancel
              </button>
              <button className="px-4 py-2 rounded bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>
        </Modal>
      </div>

      {/* Quick Links Modal */}
      <QuickLink isOpen={quickLinksModal} sidenav={sidebarOpen} onClose={() => setQuickLinksModal(false)} size="xxl">
        <div className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {links.map((item) => (
              <div key={item.name} className="flex flex-col">
                <div className="flex items-center gap-2 mb-2 font-bold text-gray-800">
                  {item.icon}
                  {item.name}
                </div>
                {item.children ? (
                  <ul className="space-y-1">
                    {item.children.map((child) => (
                      <li key={child.name}>
                        <Link
                          href={child.href}
                          className="text-gray-600 text-sm flex items-center gap-1"
                          onClick={() => setQuickLinksModal(false)}
                        >
                          <FiChevronsRight size={14} />
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : item.href ? (
                  <Link
                    href={item.href}
                    className="text-gray-600 text-sm flex items-center gap-1"
                    onClick={() => setQuickLinksModal(false)}
                  >
                    <FiChevronsRight size={14} />
                    {item.name}
                  </Link>
                ) : (
                  <p className="text-gray-500">No links available</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </QuickLink>
      {/* Session Selection Modal */}
      <Modal isOpen={sessionModalOpen} onClose={() => setSessionModalOpen(false)} title="Current Session" size="md">
        <div className="p-4">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Session</label>
            <select
              className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              value={sessionSelectId}
              onChange={(e) => setSessionSelectId(e.target.value)}
              onFocus={async () => {
                // Fetch session options only if empty (original behavior) or when explicitly refreshed via event
                // This maintains backward compatibility while allowing event-triggered refreshes
                if (sessionOptions.length === 0) {
                  fetchSessionOptionsRef.current?.();
                }
              }}
            >
              <option value="" disabled>
                Select session
              </option>
              {sessionOptions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button className="px-4 py-2 rounded bg-gray-100 text-gray-700 hover:bg-gray-200" onClick={() => setSessionModalOpen(false)}>
              Cancel
            </button>
            <button
              className="px-4 py-2 rounded bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90 disabled:opacity-50"
              disabled={!sessionSelectId}
              onClick={async () => {
                try {
                  if (sessionSelectId) {
                    localStorage.setItem("selectedSessionId", sessionSelectId);
                    const match = sessionOptions.find((s) => String(s.id) === sessionSelectId);
                    setCurrentSessionLabel(match?.name || "No Session");
                    setSessionModalOpen(false);
                    // Reload page to fetch data with new session
                    window.location.reload();
                  }
                } catch {
                  setSessionModalOpen(false);
                }
              }}
            >
              Save
            </button>
          </div>
        </div>
      </Modal>
    </aside>
  );
}