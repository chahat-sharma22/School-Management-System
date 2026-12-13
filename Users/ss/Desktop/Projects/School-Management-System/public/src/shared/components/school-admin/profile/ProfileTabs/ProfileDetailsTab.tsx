import React from "react";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";

interface ProfileDetailsTabProps {
  staffDetails?: any | null;
  studentDetails?: any | null;
}

const ProfileDetailsTab: React.FC<ProfileDetailsTabProps> = ({
  staffDetails,
  studentDetails,
}) => {
  const { t } = useTranslation();
  const formatDate = (date: { year: number; month: number; day: number } | null) =>
    date ? `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}` : t("studentInformation.profileDetail.N/A");

  const formatDecimal = (decimal: { __class__: string; decimal: string } | null | string) => {
    if (!decimal) return t("studentInformation.profileDetail.N/A");
    if (typeof decimal === 'string') return decimal;
    return `${currencySymbol}${parseFloat(decimal.decimal).toFixed(2)}`;
  };

  const formatTime = (time: { hour: number; minute: number; second: number; microsecond: number } | null) =>
    time ? `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}` : t("studentInformation.profileDetail.N/A");

  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const staffProfileDetails = {
    basicDetails: {
      title: "Basic Details",
      fields: {
        phone: { title: "Phone", value: staffDetails?.phone || t("studentInformation.profileDetail.N/A") },
        emergencyContactNumber: { title: "Emergency Contact Number", value: staffDetails?.emergencyContact || t("studentInformation.profileDetail.N/A") },
        email: { title: "Email", value: staffDetails?.email || t("studentInformation.profileDetail.N/A") },
        gender: { title: "Gender", value: staffDetails?.gender || t("studentInformation.profileDetail.N/A") },
        dateOfBirth: {
          title: "Date of Birth",
          value: formatDate(staffDetails?.dateOfBirth),
        },
        maritalStatus: { title: "Marital Status", value: staffDetails?.maritalStatus || t("studentInformation.profileDetail.N/A") },
        fatherName: { title: "Father's Name", value: staffDetails?.fatherName || t("studentInformation.profileDetail.N/A") },
        motherName: { title: "Mother's Name", value: staffDetails?.motherName || t("studentInformation.profileDetail.N/A") },
        qualification: { title: "Qualification", value: staffDetails?.qualification || t("studentInformation.profileDetail.N/A") },
        WorkExperience: { title: "Work Experience", value: staffDetails?.workExperience ? `${staffDetails.workExperience} years` : t("studentInformation.profileDetail.N/A") },
        note: { title: "Note", value: staffDetails?.note || t("studentInformation.profileDetail.N/A") },
        panCard: { title: "PAN Number", value: staffDetails?.panNumber || t("studentInformation.profileDetail.N/A") },
      },
    },
    addressDetails: {
      title: "Address Details",
      fields: {
        currentAddress: { title: "Current Address", value: staffDetails?.address || t("studentInformation.profileDetail.N/A") },
        permanentAddress: { title: "Permanent Address", value: staffDetails?.permanentAddress || t("studentInformation.profileDetail.N/A") },
      },
    },
    bankAccountDetails: {
      title: "Bank Account Details",
      fields: {
        accountTitle: { title: "Account Title", value: staffDetails?.accountTitle || t("studentInformation.profileDetail.N/A") },
        bankName: { title: "Bank Name", value: staffDetails?.bankName || t("studentInformation.profileDetail.N/A") },
        bankBranchName: { title: "Bank Branch Name", value: staffDetails?.bankBranchName || t("studentInformation.profileDetail.N/A") },
        bankAccountNumber: { title: "Bank Account Number", value: staffDetails?.bankAccountNumber || t("studentInformation.profileDetail.N/A") },
        ifscCode: { title: "IFSC Number", value: staffDetails?.ifscCode || t("studentInformation.profileDetail.N/A") },
      },
    },
    socialMediaLinks: {
      title: "Social Media Link",
      fields: {
        facebookURL: { title: "Facebook URL", value: staffDetails?.facebookUrl || t("studentInformation.profileDetail.N/A") },
        twitterURL: { title: "Twitter URL", value: staffDetails?.twitterUrl || t("studentInformation.profileDetail.N/A") },
        linkedInURL: { title: "Linkedin URL", value: staffDetails?.linkedinUrl || t("studentInformation.profileDetail.N/A") },
        instagramURL: { title: "Instagram URL", value: staffDetails?.instagramUrl || t("studentInformation.profileDetail.N/A") },
      },
    },
  };

  const studentProfileDetails = {
    basicDetails: {
      title: t("studentInformation.profileDetail.Basic Details"),
      fields: {
        admissionNo: { title: t("studentInformation.profileDetail.Admission No."), value: studentDetails?.admissionNo || t("studentInformation.profileDetail.N/A") },
        rollNumber: { title: t("studentInformation.profileDetail.Roll Number"), value: studentDetails?.rollNumber || t("studentInformation.profileDetail.N/A") },
        class: { title: t("studentInformation.profileDetail.Class"), value: studentDetails?.class_?.name || t("studentInformation.profileDetail.N/A") },
        section: { title: t("studentInformation.profileDetail.Section"), value: studentDetails?.section?.name || t("studentInformation.profileDetail.N/A") },
        admissionDate: {
          title: t("studentInformation.profileDetail.Admission Date"),
          value: formatDate(studentDetails?.admissionDate),
        },
        dateOfBirth: {
          title: t("studentInformation.profileDetail.Date Of Birth"),
          value: formatDate(studentDetails?.dateOfBirth),
        },
        category: { title: t("studentInformation.profileDetail.Category"), value: studentDetails?.category?.name || t("studentInformation.profileDetail.N/A") },
        phone: { title: t("studentInformation.profileDetail.Mobile Number"), value: studentDetails?.mobileNumber || t("studentInformation.profileDetail.N/A") },
        caste: { title: t("studentInformation.profileDetail.Caste"), value: studentDetails?.caste || t("studentInformation.profileDetail.N/A") },
        religion: { title: t("studentInformation.profileDetail.Religion"), value: studentDetails?.religion || t("studentInformation.profileDetail.N/A") },
        email: { title: t("studentInformation.profileDetail.Email"), value: studentDetails?.email || t("studentInformation.profileDetail.N/A") },
        bloodGroup: { title: t("studentInformation.profileDetail.Blood Group"), value: studentDetails?.bloodGroup || t("studentInformation.profileDetail.N/A") },
        note: { title:t("studentInformation.profileDetail.Note"), value: studentDetails?.note || t("studentInformation.profileDetail.N/A") },
        status: { title: t("studentInformation.profileDetail.Status"), value: studentDetails?.status || t("studentInformation.profileDetail.N/A") },
        rte: { title: t("studentInformation.profileDetail.RTE"), value: studentDetails?.rte ? "Yes" : "No" },
        isAlumni: { title: t("studentInformation.profileDetail.Alumni"), value: studentDetails?.isAlumni ? "Yes" : "No" },
        alumniYear: { title: t("studentInformation.profileDetail.Alumni Year"), value: studentDetails?.alumniYear || t("studentInformation.profileDetail.N/A") },
      },
    },
    addressDetails: {
      title: t("studentInformation.profileDetail.Address Details"),
      fields: {
        currentAddress: { title: t("studentInformation.profileDetail.Current Address"), value: studentDetails?.currentAddress || t("studentInformation.profileDetail.N/A") },
        permanentAddress: { title: t("studentInformation.profileDetail.Permanent Address"), value: studentDetails?.permanentAddress || t("studentInformation.profileDetail.N/A") },
        guardianAddressIsCurrent: { title: t("studentInformation.profileDetail.Guardian Address is Current"), value: studentDetails?.guardianAddressIsCurrent ? "Yes" : "No" },
        permanentAddressIsCurrent: { title: t("studentInformation.profileDetail.Permanent Address is Current"), value: studentDetails?.permanentAddressIsCurrent ? "Yes" : "No" },
      },
    },
    parentGuardianDetails: {
      title: t("studentInformation.profileDetail.Parent Guardian Details"),
      fields: {
        father: {
          title: t("studentInformation.profileDetail.Father"),
          fields: {
            name: { title: t("studentInformation.profileDetail.Father Name"), value: studentDetails?.parents?.[0]?.fatherName || t("studentInformation.profileDetail.N/A") },
            phone: { title: t("studentInformation.profileDetail.Father Phone"), value: studentDetails?.parents?.[0]?.fatherPhone || t("studentInformation.profileDetail.N/A") },
            occupation: { title: t("studentInformation.profileDetail.Father Occupation"), value: studentDetails?.parents?.[0]?.fatherOccupation || t("studentInformation.profileDetail.N/A") },
            photo: { title:t("studentInformation.profileDetail.Father Photo"), value: studentDetails?.parents?.[0]?.fatherPhoto || "" }
          }
        },
        mother: {
          title: t("studentInformation.profileDetail.Mother"),
          fields: {
            name: { title: t("studentInformation.profileDetail.Mother Name"), value: studentDetails?.parents?.[0]?.motherName || t("studentInformation.profileDetail.N/A") },
            phone: { title: t("studentInformation.profileDetail.Mother Phone"), value: studentDetails?.parents?.[0]?.motherPhone || t("studentInformation.profileDetail.N/A") },
            occupation: { title: t("studentInformation.profileDetail.Mother Occupation"), value: studentDetails?.parents?.[0]?.motherOccupation || t("studentInformation.profileDetail.N/A") },
            photo: { title: t("studentInformation.profileDetail.Mother Photo"), value: studentDetails?.parents?.[0]?.motherPhoto || "" }
          }
        },
        guardian: {
          title: t("studentInformation.profileDetail.Guardian"),
          fields: {
            name: { title: t("studentInformation.profileDetail.Guardian Name"), value: studentDetails?.parents?.[0]?.guardianName || t("studentInformation.profileDetail.N/A") },
            email: { title: t("studentInformation.profileDetail.Guardian Email"), value: studentDetails?.parents?.[0]?.guardianEmail || t("studentInformation.profileDetail.N/A") },
            relation: { title:t("studentInformation.profileDetail.Guardian Relation"), value: studentDetails?.parents?.[0]?.guardianRelation || t("studentInformation.profileDetail.N/A") },
            phone: { title: t("studentInformation.profileDetail.Guardian Phone"), value: studentDetails?.parents?.[0]?.guardianPhone || t("studentInformation.profileDetail.N/A") },
            occupation: { title: t("studentInformation.profileDetail.Guardian Occupation"), value: studentDetails?.parents?.[0]?.guardianOccupation || t("studentInformation.profileDetail.N/A") },
            photo: { title:t("studentInformation.profileDetail.Guardian Photo"), value: studentDetails?.parents?.[0]?.guardianPhoto || "" }
          }
        }
      }
    },
    transportDetails: {
      title: t("studentInformation.profileDetail.Transport Details"),
      fields: {
        pickUpPoint: { title: t("studentInformation.profileDetail.Pick-up Point"), value: studentDetails?.pickupPoint || t("studentInformation.profileDetail.N/A") },
        route: { title: t("studentInformation.profileDetail.Route"), value: studentDetails?.routeList?.name || t("studentInformation.profileDetail.N/A") },
        vehicleNumber: { title: t("studentInformation.profileDetail.Vehicle Number"), value: studentDetails?.transportVehicle || t("studentInformation.profileDetail.N/A") },
        monthlyTransportFee: { title: t("studentInformation.profileDetail.Monthly Transport Fee"), value: formatDecimal(studentDetails?.monthlyTransportFee) },
      },
    },
    hostelDetails: {
      title: t("studentInformation.profileDetail.Hostel Details"),
      fields: {
        hostel: { title: t("studentInformation.profileDetail.Hostel"), value: studentDetails?.hostel?.name || t("studentInformation.profileDetail.N/A") },
        roomNo: { title: t("studentInformation.profileDetail.Room No."), value: studentDetails?.room?.name || t("studentInformation.profileDetail.N/A") },
      },
    },
    miscellaneousDetails: {
      title: t("studentInformation.profileDetail.Miscellaneous Details"),
      fields: {
        bloodGroup: { title: t("studentInformation.profileDetail.Blood Group"), value: studentDetails?.bloodGroup || t("studentInformation.profileDetail.N/A") },
        house: { title: t("studentInformation.profileDetail.House"), value: studentDetails?.house?.name || t("studentInformation.profileDetail.N/A") },
        height: { title:t("studentInformation.profileDetail.Height (cm)"), value: studentDetails?.height || t("studentInformation.profileDetail.N/A") },
        weight: { title: t("studentInformation.profileDetail.Weight (kg)"), value: studentDetails?.weight || t("studentInformation.profileDetail.N/A") },
        measurementDate: {
          title: t("studentInformation.profileDetail.Measurement Date"),
          value: formatDate(studentDetails?.measurementDate),
        },
        previousSchoolDetails: { title: t("studentInformation.profileDetail.Previous School Details"), value: studentDetails?.previousSchoolDetails || t("studentInformation.profileDetail.N/A") },
        nationalIdNumber: { title: t("studentInformation.profileDetail.National Identification Number"), value: studentDetails?.nationalIdNumber || t("studentInformation.profileDetail.N/A") },
        localIdNumber: { title:t("studentInformation.profileDetail.Local Identification Number"), value: studentDetails?.localIdNumber || t("studentInformation.profileDetail.N/A") },
        bankAccountNumber: { title:t("studentInformation.profileDetail.Bank Account Number"), value: studentDetails?.bankAccountNumber || t("studentInformation.profileDetail.N/A") },
        bankName: { title: t("studentInformation.profileDetail.Bank Name"), value: studentDetails?.bankName || t("studentInformation.profileDetail.N/A") },
        ifscCode: { title: t("studentInformation.profileDetail.IFSC Code"), value: studentDetails?.ifscCode || t("studentInformation.profileDetail.N/A") },
      },
    },
    // libraryDetails: {
    //   title: "Library Details",
    //   fields: {
    //     hasLibraryCard: { title: "Has Library Card", value: studentDetails?.hasLibraryCard ? "Yes" : "No" },
    //     libraryCardNumber: { title: "Library Card Number", value: studentDetails?.libraryCardNumber || t("studentInformation.profileDetail.N/A") },
    //     libraryMemberId: { title: "Library Member ID", value: studentDetails?.libraryMemberId || t("studentInformation.profileDetail.N/A") },
    //   },
    // },
    // attendanceSummary: {
    //   title: "Attendance Summary",
    //   fields: {
    //     totalPresent: { title: "Total Present", value: studentDetails?.totalPresent || 0 },
    //     totalAbsent: { title: "Total Absent", value: studentDetails?.totalAbsent || 0 },
    //     totalLate: { title: "Total Late", value: studentDetails?.totalLate || 0 },
    //     totalHalfDay: { title: "Total Half Day", value: studentDetails?.totalHalfDay || 0 },
    //     totalHoliday: { title: "Total Holidays", value: studentDetails?.totalHoliday || 0 },
    //   },
    // },
    // feesDetails: {
    //   title: "Fees Details",
    //   fields: studentDetails?.feesDetail?.map((fee: any, index: number) => ({
    //     title: fee.feeMaster?.feesType?.name || `Fee ${index + 1}`,
    //     value: `${formatDecimal(fee.feeMaster?.amount)} (Due: ${formatDate(fee.feeMaster?.dueDate)}) - Group: ${fee.feeMaster?.feesGroup?.name}`,
    //   })) || [{ title: "No Fees", value: t("studentInformation.profileDetail.N/A") }],
    // },
    // discountsDetails: {
    //   title: "Fee Discounts",
    //   fields: studentDetails?.feesDiscountDetail?.map((disc: any, index: number) => ({
    //     title: disc.feesDiscount?.name || `Discount ${index + 1}`,
    //     value: `${disc.feesDiscount?.discountType} - Amount: ${formatDecimal(disc.feesDiscount?.amount)} (${disc.feesDiscount?.percentage?.decimal || 0}%)`,
    //   })) || [{ title: "No Discounts", value: t("studentInformation.profileDetail.N/A") }],
    // },
    // incidentsDetails: {
    //   title: "Student Incidents",
    //   fields: studentDetails?.studentIncidents?.map((inc: any, index: number) => ({
    //     title: `Incident ${index + 1} (${formatDate(inc.date)})`,
    //     value: `${inc.description} - Points: ${inc.totalPointsAssigned}`,
    //   })) || [{ title: "No Incidents", value: t("studentInformation.profileDetail.N/A") }],
    // },
    // totalPoints: {
    //   title: "Total Points",
    //   fields: {
    //     totalPoints: { title: "Total Points Earned", value: studentDetails?.totalPoints || 0 },
    //   },
    // },
  };

  const renderSection = (section: any, key: string) => {
    if (key === "parentGuardianDetails") {
      return (
        <div className="divide-y divide-gray-200">
          {Object.entries(section.fields).map(([parentKey, parent]: any) => (
            <div key={parentKey} className="grid grid-cols-3 gap-6 p-6">
              <div className="col-span-2 space-y-3">
                <h3 className="font-semibold text-gray-800 text-sm mb-4 pb-2 border-b border-gray-200">
                  {parent.title} {t("studentInformation.profileDetail.Information")}
                </h3>
                {Object.entries(parent.fields).map(([fieldKey, field]: any) => {
                  if (field.title.includes("Photo")) return null;
                  return (
                    <div key={fieldKey} className="grid grid-cols-2 gap-4 py-2">
                      <div className="font-medium text-gray-600 text-xs">
                        {field.title}
                      </div>
                      <div className="text-gray-900 text-xs">
                        {field?.value ?? t("studentInformation.profileDetail.N/A")}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="col-span-1 flex flex-col items-center justify-center bg-gray-50 rounded-sm p-4">
                <span className="font-medium text-gray-700 mb-3 text-xs">
                  {parent.title} {t("studentInformation.profileDetail.Photo")}
                </span>
                {parent.fields.photo?.value ? (
                  <img
                    src={parent.fields.photo.value}
                    alt={`${parent.title} Photo`}
                    className="h-28 w-28 object-cover rounded-full border-4 border-white shadow-md"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-full bg-gray-200 flex items-center justify-center border-4 border-white shadow-md">
                    <span className="text-gray-400 text-xs">{t("studentInformation.profileDetail.No Photo")}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    } else if (Array.isArray(section.fields)) {
      return (
        <div className="divide-y divide-gray-100">
          {section.fields.map((field: any, index: number) => (
            <div key={index} className="px-6 py-4">
              <div className="font-medium text-gray-700 mb-1 text-xs">{field.title}</div>
              <div className="text-gray-900 text-xs">{field.value}</div>
            </div>
          ))}
        </div>
      );
    } else {
      return (
        <div className="divide-y divide-gray-100">
          {Object.values(section.fields).map((field: any) => (
            <div
              key={field.title}
              className="grid grid-cols-3 gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
            >
              <div className="font-medium text-gray-700 col-span-1 text-xs">
                {field.title}
              </div>
              <div className="text-gray-900 col-span-2 text-xs">
                {field?.value ?? t("studentInformation.profileDetail.N/A")}
              </div>
            </div>
          ))}
        </div>
      );
    }
  };

  return (
    <div className="bg-white min-h-screen p-6">
      <div className="mx-auto">
        {staffDetails && (
          <div className="space-y-4">
            {Object.entries(staffProfileDetails).map(([key, section]) => (
              <div key={section.title} className="bg-white rounded-sm shadow-sm overflow-hidden border border-gray-200">
                <div className="bg-gradient-to-r from-[#4E99AD] to-[#4E99AD] px-6 py-4">
                  <h2 className="text-base font-semibold text-white flex items-center">
                    <span className="mr-2"></span>
                    {section.title}
                  </h2>
                </div>
                {renderSection(section, key)}
              </div>
            ))}
          </div>
        )}

        {studentDetails && (
          <div className="space-y-6">
            {Object.entries(studentProfileDetails)
              .filter(([key]) => !['healthAndMeasurement', 'identificationDetails', 'bankDetails'].includes(key))
              .map(([key, section]) => (
              <div key={section.title} className="bg-white rounded-sm shadow-sm overflow-hidden border border-gray-200">
                <div className="bg-gradient-to-r from-[#4E99AD] to-[#4E99AD] px-6 py-4">
                  <h2 className="text-base font-semibold text-white flex items-center">
                    <span className="mr-2"></span>
                    {section.title}
                  </h2>
                </div>
                {renderSection(section, key)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileDetailsTab;