"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import LibraryProfileCard from "@/shared/components/school-admin/library-issue-return/LibraryProfieCard"
import IssueBookForm from "@/shared/components/school-admin/library-issue-return/IssueBookForm"
import IssuedBookList from "@/shared/components/school-admin/library-issue-return/IssuedBooksList"
import { useTranslation } from "react-i18next";

export default function IssueReturnPage() {
    const { t } = useTranslation();
    const params = useParams();
    const searchParams = useSearchParams();
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    
    const memberId = parseInt(params.id as string);
    const memberType = searchParams.get('type') as 'student' | 'staff';
    const libraryMemberId = parseInt(searchParams.get('memberId') as string);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Desktop Layout: Side by side */}
            <div className="hidden lg:flex lg:items-start lg:gap-2">
                {/* Left Section: Profile Card - 1/3 width */}
                <div className="w-1/3">
                    <div className="bg-white shadow-sm rounded-lg">
                        <LibraryProfileCard memberId={memberId} memberType={memberType} libraryMemberId={libraryMemberId} />
                    </div>
                </div>

                {/* Right Section: Form + List - 2/3 width */}
                <div className="w-2/3 flex flex-col gap-2">
                    {/* Issue Book Form */}
                    <div className="bg-white rounded-lg shadow-sm p-4">
                        <IssueBookForm 
                            memberId={memberId} 
                            memberType={memberType} 
                            libraryMemberId={libraryMemberId}
                            onBookIssued={() => setRefreshTrigger(prev => prev + 1)}
                        />
                    </div>

                    {/* Issued Book List */}
                    <div className="bg-white rounded-lg shadow-sm p-4">
                        <IssuedBookList 
                            libraryMemberId={libraryMemberId} 
                            refreshTrigger={refreshTrigger}
                        />
                    </div>
                </div>
            </div>

            {/* Mobile/Tablet Layout: Stacked vertically */}
            <div className="lg:hidden space-y-4 p-4">
                {/* Profile Card */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                    <LibraryProfileCard memberId={memberId} memberType={memberType} libraryMemberId={libraryMemberId} />
                </div>

                {/* Issue Book Form */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <IssueBookForm 
                        memberId={memberId} 
                        memberType={memberType} 
                        libraryMemberId={libraryMemberId}
                        onBookIssued={() => setRefreshTrigger(prev => prev + 1)}
                    />
                </div>

                {/* Issued Book List */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <IssuedBookList 
                        libraryMemberId={libraryMemberId} 
                        refreshTrigger={refreshTrigger}
                    />
                </div>
            </div>
        </div>
    )
}