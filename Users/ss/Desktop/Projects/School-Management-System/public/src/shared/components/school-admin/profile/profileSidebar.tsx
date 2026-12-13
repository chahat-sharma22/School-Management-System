"use client";
import Spinner from "@/components/ui/Spinner";
import { fetchStudentResumePdf, downloadPdf } from "@/lib/api/profile/profile-details";
import { downloadStudentProfilePDF } from "@/shared/services/student/downloadprofilepdf/page"; // Adjust path to match your file structure for the PDF utility
import { StaffDetails, StudentDetails } from "@/shared/components/school-admin/profile";
import ActionTabs from "@/shared/components/school-admin/student/ActionTabs/page"; // Update this import path to match your file structure
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Person } from "@mui/icons-material";
import Image from "next/image";
import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";
import { RiDownload2Fill } from "react-icons/ri";
import { updateStudent } from "@/lib/api/student-info/student-details"; // Adjust import path to match your student API file
import ConfirmModal from "@/components/ui/ConfirmModal";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import { useState, useEffect } from "react";
import LoginDetailsDialog from "@/shared/components/school-admin/student/ActionTabs/loginCredDialog/page"; // Adjust import path to match your LoginDetailsDialog file location,
import { useTranslation } from "react-i18next";


interface LoginCredential {
  userType: string;
  username: string;
  password: string;
}

interface ProfileCardProps {
  staffDetails?: StaffDetails | null;
  studentDetails?: StudentDetails | null;
  isLoading?: boolean; 
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ staffDetails, studentDetails, isLoading = false }) => {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const role = searchParams.get('role');
  const status = searchParams.get('status');
  const isActive = status === 'active';
  console.log(isActive,"1-----------")
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [enableModalOpen, setEnableModalOpen] = useState(false);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [resumePdfData, setResumePdfData] = useState<any>(null);

  useEffect(() => {
    const loadResume = async () => {
      const studentId = studentDetails?.id;
      if (studentId) {
        try {
          const response = await fetchStudentResumePdf(studentId);
          if (response?.pdf_data?.base64) {
            setResumePdfData(response);
          } else {
            setResumePdfData(null);
          }
        } catch (error) {
          console.error("Error fetching resume PDF:", error);
          setResumePdfData(null);
        }
      } else {
        setResumePdfData(null);
      }
    };

    loadResume();
  }, [studentDetails?.id]);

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
        <p className="text-gray-600 text-lg font-medium">{t("studentInformation.studentDetails.No Data Found")}</p>
      </div>
    );
  }

  const studentName = `${studentDetails?.firstName || ""} ${studentDetails?.lastName || ""}`.trim() || "Unknown Student";

  const loginCredentials: LoginCredential[] = [
    {
      userType: "Student",
      username: studentDetails?.admissionNo || "STU001",
      password: "studentPass123",
    },
    {
      userType: "Parent",
      username: `${studentDetails?.admissionNo || "STU001"}-parent@example.com`,
      password: "parentPass123",
    },
  ];

  const loginUrl = "https://your-school-portal.com/login";

  const formatDate = (date: { year: number; month: number; day: number }) =>
    `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;

  const handleDownloadStudentResume = async () => {
    try {
      if (resumePdfData?.pdf_data?.base64) {
        downloadPdf(resumePdfData.pdf_data.base64, resumePdfData.filename || "resume.pdf");
      } else {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Resume PDF data not available")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } catch (error: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Error downloading student resume")}
          subText={error?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  // Updated: Define handler for ActionTabs print (calls PDF generation)
  const handlePrint = async () => {
    try {
      const studentId = studentDetails?.id;
      if (studentId) {
        await downloadStudentProfilePDF(studentId);
      } else {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Student ID not found for PDF generation")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } catch (error: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Error generating student profile PDF")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleEdit = () => {
    const studentId = studentDetails?.id;
    if (studentId) {
      router.push(`/school-admin/student-information/student-details/edit/${studentId}`);
    } else {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Student ID not found for edit navigation")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleDollar = () => {
    const studentId = studentDetails?.id;
    if (studentId) {
      router.push(`/school-admin/fees-details/collect-fees/${studentId}`);
    } else {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Student ID not found for fees collection navigation")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    }
  };

  const handleDisable = () => {
    setDisableModalOpen(true);
  };

  const handleEnable = () => {
    setEnableModalOpen(true);
  };

  // Confirm disable
  const handleConfirmDisable = async () => {
    try {
      const studentId = studentDetails?.id;
      if (studentId) {
        await updateStudent(studentId, { status: "inactive" });
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("studentInformation.studentDetails.Student status updated to inactive successfully!")}
            subText={studentName}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        // Update URL params
        const newSearchParams = new URLSearchParams(searchParams.toString());
        newSearchParams.set('status', 'inactive');
        router.replace(`${pathname}?${newSearchParams.toString()}`, { scroll: false });
      } else {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Student ID not found for status update")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } catch (error: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to update student status")}
          subText={error?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setDisableModalOpen(false);
    }
  };

  // Confirm enable
  const handleConfirmEnable = async () => {
    try {
      const studentId = studentDetails?.id;
      if (studentId) {
        await updateStudent(studentId, { status: "active" });
        toast.custom((tItem) => (
          <Toast
            type="success"
            message={t("studentInformation.studentDetails.Student status updated to active successfully!")}
            subText={studentName}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
        // Update URL params
        const newSearchParams = new URLSearchParams(searchParams.toString());
        newSearchParams.set('status', 'active');
        router.replace(`${pathname}?${newSearchParams.toString()}`, { scroll: false });
      } else {
        toast.custom((tItem) => (
          <Toast
            type="error"
            message={t("studentInformation.studentDetails.Student ID not found for status update")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    } catch (error: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("studentInformation.studentDetails.Failed to update student status")}
          subText={error?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setEnableModalOpen(false);
    }
  };

  return (
    <>
      <div className="bg-white min-h-[calc(100vh-6rem)] rounded-sm shadow-sm p-6 pb-0 flex flex-col items-center h-fit">
        {staffDetails && (
          <div className="flex flex-col items-center w-full">
            {/* Profile Image / Icon */}
            <div className="w-24 h-24 rounded-full overflow-hidden bg-[#4E99AD]/30 flex items-center justify-center text-6xl">
              {staffDetails.attachmentUrl ? (
                <Image
                  src={staffDetails.attachmentUrl}
                  alt={`${staffDetails.firstName} ${staffDetails.lastName}`}
                  width={144}
                  height={144}
                  className="object-cover w-full h-full"
                />
              ) : (
                <Person fontSize="inherit" className="text-white" />
              )}
            </div>
            {/* Name */}
            <h2 className="mt-2 mb-2 text-2xl font-semibold text-center">
              {staffDetails.firstName} {staffDetails?.lastName}
            </h2>
            {/* Teacher Rating */}
            {staffDetails?.averageRating?.decimal !== undefined && (
              <div className="mt-2 flex flex-col items-center">
                {/* Stars */}
                <div className="flex items-center text-yellow-500 text-lg">
                  {Array.from({ length: 5 }, (_, i) => {
                    const rating = parseFloat(staffDetails.averageRating.decimal) || 0;
                    const fullStars = Math.floor(rating);
                    const hasHalfStar = rating - fullStars >= 0.5;
                    if (i < fullStars) {
                      return <FaStar key={i} size={24} />;
                    } else if (i === fullStars && hasHalfStar) {
                      return <FaStarHalfAlt key={i} size={24} />;
                    } else {
                      return <FaRegStar key={i} size={24} />;
                    }
                  })}
                </div>
                {/* Text below */}
                <p className="text-gray-600 text-sm mt-1">
                  {parseFloat(staffDetails.averageRating.decimal).toFixed(1)} average based on{" "}
                  {staffDetails.ratingCount} {staffDetails.ratingCount === 1 ? "Review" : "Reviews"}.
                </p>
              </div>
            )}
            {/* Staff Details */}
            <div className="w-full max-w-md mt-4 space-y-4 divide-y divide-gray-200 text-sm">
              <div className="flex justify-between">
                <strong>Staff ID:</strong> <span>{staffDetails.staffId}</span>
              </div>
              <div className="flex justify-between">
                <strong>Role:</strong> <span>{staffDetails.role?.name}</span>
              </div>
              <div className="flex justify-between">
                <strong>Designation:</strong> <span>{staffDetails.designation?.name}</span>
              </div>
              <div className="flex justify-between">
                <strong>Department:</strong> <span>{staffDetails.department?.name}</span>
              </div>
              <div className="flex justify-between">
                <strong>EPF No.:</strong> <span>{staffDetails.epfNo}</span>
              </div>
              <div className="flex justify-between">
                <strong>Basic Salary:</strong> <span>{staffDetails.basicSalary?.decimal}</span>
              </div>
              <div className="flex justify-between">
                <strong>Contract Type:</strong> <span>{staffDetails.contractType}</span>
              </div>
              <div className="flex justify-between">
                <strong>Work Shift:</strong> <span>{staffDetails.workShift}</span>
              </div>
              <div className="flex justify-between">
                <strong>Work Location:</strong> <span>{staffDetails.workLocation}</span>
              </div>
              <div className="flex justify-between mb-0">
                <strong>Date Of Joining:</strong>{" "}
                <span>{formatDate(staffDetails.dateOfJoining)}</span>
              </div>
              {/* Barcode & QR Code */}
              {staffDetails.barCodeUrl && (
                <div className="py-2 flex justify-between mb-0">
                  <strong>Barcode:</strong>
                  <div className="mt-1">
                    <Image src={staffDetails.barCodeUrl} alt="Barcode" width={100} height={100} />
                  </div>
                </div>
              )}
              {staffDetails.qrCodeUrl && (
                <div className="py-2 flex justify-between mb-0">
                  <strong>QR Code:</strong>
                  <div className="mt-1">
                    <Image src={staffDetails.qrCodeUrl} alt="QR Code" width={100} height={100} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {studentDetails && (
          <div className="flex flex-col items-center w-full">
            {/* Profile Image / Icon */}
            <div className="w-24 h-24 rounded-full overflow-hidden bg-[#4E99AD]/30 flex items-center justify-center text-6xl">
              {studentDetails.studentPhotoUrl ? (
                <Image
                  src={studentDetails?.studentPhotoUrl}
                  alt={`${studentDetails.firstName} ${studentDetails.lastName}`}
                  width={144}
                  height={144}
                  className="object-cover w-full h-full"
                />
              ) : (
                <Person fontSize="inherit" className="text-white" />
              )}
            </div>
            {/* Name */}
            <h2 className="mt-4 text-2xl font-semibold text-center">
              {studentDetails.firstName} {studentDetails?.lastName}
            </h2>
            {/* Action Tabs - Only display if role is 'student' */}
            {role === 'student' && (
              <ActionTabs
                onPrint={handlePrint}
                onEdit={handleEdit}
                onDollar={handleDollar}
                onDisable={handleDisable}
                onEnable={handleEnable}
                isActive={isActive}
                // Print is always shown, so no showPrint prop needed (or set to true if required)
              />
            )}
            {/* Student Details */}
            <div className="w-full max-w-md mt-4 space-y-4 divide-y divide-gray-200 text-sm">
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.AdmissionNo")}</strong> <span>{studentDetails.admissionNo}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.RollNumber")}</strong> <span>{studentDetails.rollNumber}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.Class")}</strong> <span>{studentDetails?.class_.name}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.SectionNo")}</strong> <span>{studentDetails.section.name}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.Gender")}</strong> <span>{studentDetails.gender}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.RTE")}</strong> <span>{String(studentDetails.rte)}</span>
              </div>
              <div className="flex justify-between">
                <strong>{t("studentInformation.studentDetails.BehaviourScore")}</strong> <span>{studentDetails?.totalPoints}</span>
              </div>
              {/* Download Resume - Only show if resume PDF data is available */}
              {resumePdfData && (
                <div className="flex justify-between">
                  <strong>{t("studentInformation.studentDetails.DownloadResume")}</strong>
                  <RiDownload2Fill
                    size={20}
                    onClick={handleDownloadStudentResume}
                    className="text-gray-400 hover:text-[#4E99AD] cursor-pointer"
                  />
                </div>
              )}
              {/* Barcode & QR Code */}
              {studentDetails.barCodeUrl && (
                <div className="py-2 flex justify-between mb-0">
                  <strong>{t("studentInformation.studentDetails.Barcode")}</strong>
                  <div className="mt-1">
                    <Image src={studentDetails.barCodeUrl} alt="Barcode" width={100} height={100} />
                  </div>
                </div>
              )}
              {studentDetails.qrCodeUrl && (
                <div className="py-2 flex justify-between mb-0">
                  <strong>{t("studentInformation.studentDetails.QRCode")}</strong>
                  <div className="mt-1">
                    <Image src={studentDetails.qrCodeUrl} alt="QR Code" width={100} height={100} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {/* Disable Confirmation Modal */}
        <ConfirmModal
          isOpen={disableModalOpen}
          onClose={() => setDisableModalOpen(false)}
          onConfirm={handleConfirmDisable}
          title={t("studentInformation.studentDetails.Are you sure?")}
          message={`This action will disable the student (${studentName})!`}
          confirmLabel={t("studentInformation.studentDetails.Yes, Disable It")}
          cancelLabel={t("studentInformation.studentDetails.Cancel")}
          type="delete"
        />
        {/* Enable Confirmation Modal */}
        <ConfirmModal
          isOpen={enableModalOpen}
          onClose={() => setEnableModalOpen(false)}
          onConfirm={handleConfirmEnable}
          title={t("studentInformation.studentDetails.Are you sure?")}
          message={`This action will enable the student (${studentName})!`}
          confirmLabel={t("studentInformation.studentDetails.Yes, Enable It")}
          cancelLabel={t("studentInformation.studentDetails.Cancel")}
          type="delete"
        />
      </div>
      {/* Login Details Dialog - Only for students */}
      {studentDetails && role === 'student' && (
        <LoginDetailsDialog
          isOpen={showLoginDialog}
          onClose={() => setShowLoginDialog(false)}
          name={studentName}
          credentials={loginCredentials}
          loginUrl={loginUrl}
        />
      )}
    </>
  );
};