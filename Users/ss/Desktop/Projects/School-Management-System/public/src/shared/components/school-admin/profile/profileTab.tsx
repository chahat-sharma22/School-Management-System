'use client';

import React, { useState } from 'react';
import { Menu, X, Key } from 'lucide-react';
import ProfileDetailsTab from './ProfileTabs/ProfileDetailsTab';
import { StaffDetails, StudentDetails } from "@/shared/components/school-admin/profile";
import Spinner from '@/components/ui/Spinner';
import PayrollTab from './ProfileTabs/PayrollTab';
import LeavesTab from './ProfileTabs/leavesTab';
import AttendanceTab from './ProfileTabs/attendance';
import TimelineTab from './ProfileTabs/timelineTab';
import DocumentsTab from './ProfileTabs/documentsTab';
import FeesTable from './ProfileTabs/feesTab';
import ExamTab from './ProfileTabs/examTab';
import StudentBehaviourTab from './ProfileTabs/studentBehaviourTab';
import StaffSidebar from './hamburger/page';
import { ChangePasswordDialog } from './ProfileTabs/changepassword';
import { useTranslation } from "react-i18next";
import { useSearchParams } from 'next/navigation';

interface UserDetailsProps {
    staffDetails?: StaffDetails | null;
    studentDetails?: StudentDetails | null;
    isLoading?: boolean;
}

const ProfileTab: React.FC<UserDetailsProps> = ({ staffDetails, studentDetails, isLoading = false }) => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<string>("Profile");
    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
    const [isChangePasswordOpen, setIsChangePasswordOpen] = useState<boolean>(false);
    const [isPasswordLoading, setIsPasswordLoading] = useState<boolean>(false);
    const searchParams = useSearchParams();

    const tabs = staffDetails
        ? ["Profile", "Payroll", "Leaves", "Attendance", "Documents", "Timeline"]
        : [t("studentInformation.profileDetail.Profile"), t("studentInformation.profileDetail.Fees"), t("studentInformation.profileDetail.Exam"), t("studentInformation.profileDetail.Attendance"), t("studentInformation.profileDetail.Documents"), t("studentInformation.profileDetail.Timeline"), t("studentInformation.profileDetail.Student Behaviour")];

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const handleCloseSidebar = () => {
        setIsSidebarOpen(false);
    };

    const handleOpenChangePassword = () => {
        setIsChangePasswordOpen(true);
    };

    const handleCloseChangePassword = () => {
        setIsChangePasswordOpen(false);
    };
    const urlRole = searchParams.get('role') || "super_admin";

    const handlePasswordSubmit = async (passwords: { newPassword: string; confirmPassword: string }) => {
        setIsPasswordLoading(true);
        try {
            // Placeholder for actual password update logic (e.g., API call)
            await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
        } catch (error) {
            throw new Error('Failed to update password');
        } finally {
            setIsPasswordLoading(false);
        }
    };

    const user_type = localStorage.getItem('productRole') || "";

    if (isLoading) {
        return (
            <div className="bg-white min-h-[calc(100vh-6rem)] rounded-xl p-4 shadow flex items-center justify-center">
                <Spinner size={40} color="#003EBF" />
            </div>
        );
    }

    if (!staffDetails && !studentDetails) {
        return (
            <div className="bg-white min-h-[calc(100vh-6rem)] rounded-xl p-4 shadow flex items-center justify-center">
                <p className="text-gray-600 text-lg font-medium">{t("studentInformation.profileDetail.No Data Found")}</p>
            </div>
        );
    }

    return (
        <div className="relative bg-white shadow-md rounded-lg overflow-hidden">
            {/* Enhanced Tab Navigation */}
            <div className="border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                <div className="flex items-center overflow-x-auto scrollbar-hide">
                    <div className="flex flex-1">
                        {tabs.map((tab, index) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`
                                    relative flex-shrink-0 px-5 py-4 text-sm font-medium 
                                    transition-all duration-300 ease-in-out
                                    whitespace-nowrap focus:outline-none
                                    ${activeTab === tab
                                        ? "text-[#4E99AD]"
                                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                                    }
                                `}
                            >
                                <span className="relative z-10">{tab}</span>
                                {activeTab === tab && (
                                    <>
                                        <div className="absolute inset-0 bg-[#4E99AD]/10 opacity-50" />
                                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#4E99AD] to-[#4E99AD]/80" />
                                    </>
                                )}
                                {index < tabs.length - 1 && (
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 h-6 w-px bg-gray-200" />
                                )}
                            </button>
                        ))}
                    </div>
                    {/* Key Icon */}
                    {!["student", "parent"].includes(urlRole) && (<button
                        onClick={handleOpenChangePassword}
                        className="flex-shrink-0 px-4 py-4 text-gray-600 hover:text-gray-900 focus:outline-none"
                    >
                        <Key className="w-6 h-6" />
                    </button>)}
                    {/* Hamburger Icon */}
                    {["IT Admin", "Super Admin", "Accountant"].includes(user_type) && (
                        <button
                            onClick={toggleSidebar}
                            className="flex-shrink-0 px-4 py-4 text-gray-600 hover:text-gray-900 focus:outline-none"
                        >
                            {isSidebarOpen ? (
                                <X className="w-6 h-6" />
                            ) : (
                                <Menu className="w-6 h-6" />
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Tab Content with fade transition */}
            <div className="animate-fadeIn">
                {activeTab === "Profile" && (
                    <ProfileDetailsTab staffDetails={staffDetails} studentDetails={studentDetails} />
                )}
                {activeTab === "Payroll" && staffDetails && (
                    <PayrollTab />
                )}
                {activeTab === "Leaves" && staffDetails && (
                    <LeavesTab />
                )}
                {activeTab === "Attendance" && (staffDetails || studentDetails) && (
                    <AttendanceTab />
                )}
                {activeTab === "Documents" && (staffDetails || studentDetails) && (
                    <DocumentsTab />
                )}
                {activeTab === "Timeline" && (studentDetails || staffDetails) && (
                    <TimelineTab />
                )}
                {activeTab === "Fees" && studentDetails && (
                    <FeesTable />
                )}
                {activeTab === "Exam" && studentDetails && (
                    <ExamTab />
                )}
                {activeTab === "Student Behaviour" && studentDetails && (
                    <StudentBehaviourTab />
                )}
            </div>

            {/* Change Password Dialog */}
            <ChangePasswordDialog
                isOpen={isChangePasswordOpen}
                onClose={handleCloseChangePassword}
                isLoading={isPasswordLoading}
            />

            {/* Sidebar */}
            <div
                className={`
                    fixed top-0 right-0 h-screen w-80 bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50
                    ${isSidebarOpen ? "translate-x-0" : "translate-x-full"}
                `}
            >
                <StaffSidebar isOpen={isSidebarOpen} onClose={handleCloseSidebar} />
            </div>

            {/* Overlay when sidebar is open */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 bg-opacity-50 z-40"
                    onClick={toggleSidebar}
                />
            )}

            <style jsx>{`
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                
                .animate-fadeIn {
                    animation: fadeIn 0.3s ease-out;
                }
                
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    );
}

export default ProfileTab;