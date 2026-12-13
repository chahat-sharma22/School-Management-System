"use client";

import { Person } from "@mui/icons-material";
import { CircularProgress } from "@mui/material";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getLibraryMemberDetails } from "@/lib/api/library/issue-return";
import { toast } from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";


interface LibraryMemberDetails {
  id: number;
  member_id: string;
  library_card_no: string;
  member_type: string;
  name: string;
  admission_no: string;
  phone: string;
  email: string;
  membership_date: {
    __class__: string;
    year: number;
    month: number;
    day: number;
  };
  status: string;
  max_books_allowed: number;
  current_books_issued: number;
  student: number | null;
  staff: number | null;
  'student.': {
    qr_code_url?: string;
    bar_code_url?: string;
    qr_code_key?: string;
    bar_code_key?: string;
    student_photo_url? : string;
    gender?: string;
    date_of_birth?: {
      __class__: string;
      year: number;
      month: number;
      day: number;
    };
    current_academic_year: number;
    'current_academic_year.': {
      name: string;
      id: number;
    };
  } | null;
  'staff.': {
    qr_code_url?: string;
    bar_code_url?: string;
    qr_code_key?: string;
    bar_code_key?: string;
    gender?: string;
    attachment_url?: string;
    date_of_birth?: {
      __class__: string;
      year: number;
      month: number;
      day: number;
    };
    designation: number;
    'designation.': {
      name: string;
      id: number;
    };
  } | null;
}

interface LibraryProfileCardProps {
  memberId: number;
  memberType: 'student' | 'staff';
  libraryMemberId: number;
}

export default function LibraryProfileCard({ memberId, memberType, libraryMemberId }: LibraryProfileCardProps) {
  const { t } = useTranslation();
  const [memberDetails, setMemberDetails] = useState<LibraryMemberDetails | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const fetchMemberDetails = async () => {
      try {
        setLoading(true);
        const details = await getLibraryMemberDetails(memberId, memberType);
        setMemberDetails(details);  
      } catch (error) {
        console.error('Failed to fetch member details:', error);
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("Library.Issue.Failed to fetch member details!")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } finally {
        setLoading(false);
      }
    };

    if (memberId && memberType) {
      fetchMemberDetails();
    }
  }, [memberId, memberType]);

  if (loading) {
    return (
      <div className="w-full bg-white flex items-center justify-center py-12">
        <div className="text-center">
          <CircularProgress size={32} color="primary" />
          <p className="mt-2 text-gray-600">{t("Library.Issue.Loading member details...")}</p>
        </div>
      </div>
    );
  }

  if (!memberDetails) {
    return (
      <div className="w-full bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">{t("Library.Issue.Member details not found")}</p>
        </div>
      </div>
    );
  }


  const getQrCodeUrl = () => {
    return memberType === 'student' 
      ? (memberDetails as any)['student.']?.qr_code_url 
      : (memberDetails as any)['staff.']?.qr_code_url;
  };

  const getBarCodeUrl = () => {
    return memberType === 'student' 
      ? (memberDetails as any)['student.']?.bar_code_url 
      : (memberDetails as any)['staff.']?.bar_code_url;
  };

  const getGender = () => {
    return memberType === 'student' 
      ? (memberDetails as any)['student.']?.gender 
      : (memberDetails as any)['staff.']?.gender;
  };

  const getProfileUrl = () => {
    return memberType === 'student' 
      ? (memberDetails as any)['student.']?.student_photo_url 
      : (memberDetails as any)['staff.']?.attachment_url;
  }

  const getAcademicYear = () => {
    return memberType === 'student' ? (memberDetails as any)['student.']?.current_academic_year?.name : null;
  };

  return (
    <div className="w-full bg-white flex flex-col rounded-lg">
      {/* Profile Image / Icon */}
      <div className="flex justify-center pt-6">
        <div className="w-20 h-20 rounded-full overflow-hidden bg-blue-300 flex items-center justify-center">
          {getProfileUrl() ? (
            <Image 
              src={getProfileUrl()!} 
              alt="Profile" 
              width={80} 
              height={80}
              className="w-full h-full object-cover"
            />
          ) : (
            <Person fontSize="large" className="text-white" />
          )}
        </div>
      </div>

      {/* Name */}
      <h2 className="mt-4 text-xl font-semibold text-center px-4">
        {memberDetails.name || "—"}
      </h2>

      {/* Member Details */}
      <div className="px-4 py-4 space-y-3 text-sm">
        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.MemberID')}</span> 
          <span className="text-blue-800 font-semibold">{memberDetails.member_id || "—"}</span>
        </div>
        
        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className="font-medium">{t('Library.Issue.LibraryCard')}</span> 
          <span className="text-blue-800 font-semibold">{memberDetails.library_card_no || "—"}</span>
        </div>

        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.AdmissionNo')}</span> 
          <span className="text-blue-800 font-semibold">{memberDetails.admission_no || "—"}</span>
        </div>

        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.Gender')}</span> "
          <span className="text-blue-800 font-semibold capitalize">{getGender() || "—"}</span>
        </div>

        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.MemberType')}</span> 
          <span className="text-blue-800 font-semibold capitalize">{memberDetails.member_type || "—"}</span>
        </div>

        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.MobileNumber')}</span> 
          <span className="text-blue-800 font-semibold">{memberDetails.phone || "—"}</span>
        </div>

        <div className="flex justify-between items-center border-b-1 border-gray-200 pb-2">
          <span className=" font-medium">{t('Library.Issue.SessionYear')}</span> 
          <span className="text-blue-800 font-semibold">2024-2025</span>
        </div>

        {/* Barcode & QR Code */}
        <div className="space-y-4">
          {getBarCodeUrl() && (
            <div className="flex items-top justify-between border-b-1 border-gray-200 pb-2">
              <p className="font-medium">{t("Library.Issue.Barcode")}</p>
              <div>
                <Image src={getBarCodeUrl()!} alt="Barcode" width={120} height={60} />
              </div>
            </div>
          )}
          
          {getQrCodeUrl() && (
            <div className="flex items-top justify-between">
              <p className="font-medium">{t("Library.Issue.QR Code")}</p>
              <div>
                <Image src={getQrCodeUrl()!} alt="QR Code" width={80} height={80} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}