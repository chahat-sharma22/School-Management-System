'use client'
import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { fetchStaffProfileDetails, fetchStudentProfileDetails } from '@/lib/api/profile/profile-details'
import { ProfileCard } from './profileSidebar'
import ProfileTab from './profileTab'

interface DecimalField {
  __class__: string
  decimal: string
}

interface DateField {
  __class__: string
  year: number
  month: number
  day: number
}

interface DatetimeField {
  __class__: "datetime"
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  microsecond: number
}

interface TimeField {
  __class__: "time"
  hour: number
  minute: number
  second: number
  microsecond: number
}

interface Designation {
  name: string
  id: number
}

interface Role {
  name: string
  id: number
}

interface Department {
  name: string
  id: number
}

interface Earning {
  description: string
  amount: DecimalField
  id: number
}

interface Deduction {
  description: string
  amount: DecimalField
  id: number
}

interface Payroll {
  id: number
  number: string
  year: string
  month: string
  status: string
  paymentMode: string
  paymentDate: DateField
  grossSalary: DecimalField
  netSalary: DecimalField
  basicSalary: DecimalField
  tax: DecimalField
  totalGrossSalary: DecimalField
  totalEarnings: DecimalField
  totalNetPaid: DecimalField
  totalDeductions: DecimalField
  earnings: Earning[]
  deductions: Deduction[]
}

export interface StaffDetails {
  id: number
  staffId: string
  firstName: string
  lastName: string
  accountTitle: string
  email: string
  phone: string
  panNumber: string
  epfNo: string
  maritalStatus: string
  gender: string
  contractType: string
  designation: Designation
  role: Role
  department: Department
  basicSalary: DecimalField
  dateOfJoining: DateField
  dateOfBirth: DateField
  qrCodeUrl: string
  barCodeUrl: string
  address: string
  permanentAddress: string
  workLocation: string
  note: string
  bankName: string | null
  bankBranchName: string | null
  bankAccountNumber: string | null
  ifscCode: string | null
  emergencyContact: string
  fatherName: string
  motherName: string
  qualification: string
  workExperience: string
  workShift: string
  facebookUrl: string
  twitterUrl: string
  instagramUrl: string
  linkedinUrl: string
  attachmentUrl: string | null
  maternityLeave: string | null
  medicalLeave: string | null
  casualLeave: string | null
  sickLeave: string | null
  documents: any[]
  attendances: any[]
  leaves: any[]
  payrolls: Payroll[]
  ratingCount: number
  averageRating: DecimalField
}

interface FeesType {
  id: number
  name: string
}

interface FeesGroup {
  id: number
  name: string
}

interface ResumeEntry {
  id: number
  sectionType: string
  institute?: string | null
  designation?: string | null
  about?: string | null
  age?: number | null
  relation?: string | null
  location?: string | null
  course?: string | null
  name?: string | null
  skillCategory?: string | null
  year?: string | null
  contact?: string | null
  profession?: string | null
  details?: string | null
  university?: string | null
}

interface Sibling {
  id: number
  firstName: string
  lastName: string
  admissionNo: string
  rollNumber: string
  className: string
  sectionName: string
}

interface SiblingEntry {
  id: number
  sibling: Sibling
}

interface ClassSection {
  id: number
  className: string
  sectionName: string
}

interface FeeDetail {
  id: number
  feeMaster: {
    id: number
    feesType: FeesType
    amount: DecimalField
    dueDate: DateField
    feesGroup: FeesGroup
  }
}

interface FeesDiscount {
  id: number
  name: string
  discountType: string
  amount: DecimalField
  percentage: DecimalField
}

interface FeesDiscountDetail {
  id: number
  feesDiscount: FeesDiscount
}

interface IncidentType {
  id: number
  title: string
  point: number
  isNegative: boolean
}

interface StudentIncident {
  id: number
  description: string
  date: DateField
  totalPointsAssigned: number
  incidentTypes: IncidentType[]
}

interface Document {
  id: number
  title: string
  documentUrl: string
  documentFilename: string
}

interface AttendanceRecord {
  id: number
  date: DateField
  status: string
  entryTime: TimeField
  exitTime: TimeField
  note: string | null
  source: string | null
}

interface LeaveRecord {
  id: number
  applyDate: DateField
  fromDate: DateField
  toDate: DateField
  reason: string
  status: string
  approvedBy: { firstName: string; lastName: string } | null
  attachmentUrl: string | null
  attachmentFilename: string | null
}

interface TimelineEntry {
  id: number
  title: string
  timelineDate: DateField
  description: string
  createdBy: string
  createdOn: DatetimeField | null
  active: boolean
  visibleTo: boolean
  attachmentUrl: string | null
  attachmentFilename: string | null
  attachmentMimeType: string | null
  attachmentSize: number | null
}

interface Parent {
  id: number
  guardianName: string
  guardianPhone: string
  guardianEmail: string
  guardianOccupation: string
  guardianAddress: string
  guardianRelation: string
  guardianPhoto: string | null
  guardianIs: string
  fatherName: string
  fatherPhone: string
  fatherOccupation: string
  fatherPhoto: string | null
  motherName: string
  motherPhone: string
  motherOccupation: string
  motherPhoto: string | null
}

export interface StudentDetails {
  id: number
  admissionNo: string
  rollNumber: string
  firstName: string
  lastName: string
  gender: string
  dateOfBirth: DateField
  caste: string
  religion: string
  email: string
  mobileNumber: string
  admissionDate: DateField
  feesMonth: string
  isAlumni: boolean
  alumniYear: number | null
  bloodGroup: string | null
  height: number | null
  weight: number | null
  measurementDate: DateField | null
  currentAddress: string
  permanentAddress: string
  guardianAddressIsCurrent: boolean
  permanentAddressIsCurrent: boolean
  nationalIdNumber: string
  localIdNumber: string
  rte: boolean
  class_: { id: number; name: string }
  section: { id: number; name: string }
  category: { id: number; name: string }
  currentAcademicYear: { id: number; name: string }
  house: { id: number; name: string } | null
  hostel: { id: number; name: string } | null
  room: { id: number; name: string } | null
  pickupPoint: number | null
  routeList: { id: number; name: string } | null
  transportVehicle: string | null
  monthlyTransportFee: DecimalField | null
  hasLibraryCard: boolean
  libraryCardNumber: string | null
  libraryMemberId: number | null
  studentPhotoUrl: string | null
  studentPhotoFilename: string
  qrCodeUrl: string
  barCodeUrl: string
  bankAccountNumber: string
  bankName: string
  ifscCode: string
  note: string
  previousSchoolDetails: string
  status: string
  totalPoints: number
  totalPresent: number
  totalLate: number
  totalAbsent: number
  totalHalfDay: number
  totalHoliday: number
  parents: Parent[]
  attendanceRecords: AttendanceRecord[]
  leaveRecords: LeaveRecord[]
  studentIncidents: StudentIncident[]
  documents: Document[]
  resumeEntries: ResumeEntry[]
  siblings: SiblingEntry[]
  classSections: ClassSection[]
  feesDetail: FeeDetail[]
  feesDiscountDetail: FeesDiscountDetail[]
  timelineEntries: TimelineEntry[]
}

const UserProfile = () => {
  const [staffDetails, setStaffDetails] = useState<StaffDetails | null>(null)
  const [studentDetails, setStudentDetails] = useState<StudentDetails | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const searchParams = useSearchParams()

  // Listen for student switch events
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "student") {
        setRefreshKey(prev => prev + 1)
      }
    };

    const handleStudentSwitch = (e: CustomEvent) => {
      setRefreshKey(prev => prev + 1)
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("studentSwitched", handleStudentSwitch as EventListener);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("studentSwitched", handleStudentSwitch as EventListener);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController()

    async function getUserDetails() {
      try {
        const role = searchParams.get('role')
        const id = searchParams.get('id')

        if (role && id) {
          if (role.toLowerCase() === 'student') {
            const studentId = Number(id)
            if (!isNaN(studentId)) {
              const details = await fetchStudentProfileDetails(studentId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStudentDetails: StudentDetails = {
                  id: row.id,
                  admissionNo: row.admission_no,
                  rollNumber: row.roll_number,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  dateOfBirth: row.date_of_birth,
                  email: row.email,
                  mobileNumber: row.mobile_number,
                  gender: row.gender,
                  rte: row.rte,
                  bloodGroup: row.blood_group,
                  caste: row.caste,
                  religion: row.religion,
                  status: row.status,
                  admissionDate: row.admission_date,
                  measurementDate: row.measurement_date,
                  height: row.height,
                  weight: row.weight,
                  alumniYear: row.alumni_year,
                  isAlumni: row.is_alumni,
                  totalPoints: row.total_points,
                  totalHoliday: row.total_holiday,
                  totalPresent: row.total_present,
                  totalAbsent: row.total_absent,
                  totalHalfDay: row.total_half_day,
                  totalLate: row.total_late,
                  nationalIdNumber: row.national_id_number,
                  localIdNumber: row.local_id_number,
                  monthlyTransportFee: row.monthly_transport_fee,
                  room: row["room."] ? { id: row["room."].id, name: row["room."].name } : null,
                  hasLibraryCard: row.has_library_card,
                  libraryCardNumber: row.library_card_number,
                  libraryMemberId: row.library_member_id,
                  currentAddress: row.current_address,
                  permanentAddress: row.permanent_address,
                  permanentAddressIsCurrent: row.permanent_address_is_current,
                  guardianAddressIsCurrent: row.guardian_address_is_current,
                  bankName: row.bank_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  barCodeUrl: row.bar_code_url,
                  qrCodeUrl: row.qr_code_url,
                  studentPhotoUrl: row.student_photo_url,
                  studentPhotoFilename: row.student_photo_filename,
                  previousSchoolDetails: row.previous_school_details,
                  feesMonth: row.fees_month,
                  class_: row["class_."] ? { id: row["class_."].id, name: row["class_."].name } : { id: 0, name: "" },
                  section: row["section."] ? { id: row["section."].id, name: row["section."].name } : { id: 0, name: "" },
                  category: row["category."] ? { id: row["category."].id, name: row["category."].name } : { id: 0, name: "" },
                  currentAcademicYear: row["current_academic_year."] ? { id: row["current_academic_year."].id, name: row["current_academic_year."].name } : { id: 0, name: "" },
                  house: row["house."] ? { id: row["house."].id, name: row["house."].name } : null,
                  parents: (row["parents."] || []).map((p: any) => ({
                    id: p.id,
                    guardianName: p.guardian_name,
                    guardianPhone: p.guardian_phone,
                    guardianEmail: p.guardian_email,
                    guardianOccupation: p.guardian_occupation,
                    guardianAddress: p.guardian_address,
                    guardianRelation: p.guardian_relation,
                    guardianPhoto: p.guardian_photo_url,
                    guardianIs: p.guardian_is,
                    fatherName: p.father_name,
                    fatherPhone: p.father_phone,
                    fatherOccupation: p.father_occupation,
                    fatherPhoto: p.father_photo_url,
                    motherName: p.mother_name,
                    motherPhone: p.mother_phone,
                    motherOccupation: p.mother_occupation,
                    motherPhoto: p.mother_photo_url,
                  })),
                  siblings: (row["siblings."] || []).map((s: any) => ({
                    id: s.id,
                    sibling: s["sibling."] ? {
                      id: s["sibling."].id,
                      firstName: s["sibling."].first_name,
                      lastName: s["sibling."].last_name,
                      admissionNo: s["sibling."].admission_no,
                      rollNumber: s["sibling."].roll_number,
                      className: s["sibling."]["class_."]?.name || '',
                      sectionName: s["sibling."].section?.name || '',
                    } : { id: 0, firstName: '', lastName: '', admissionNo: '', rollNumber: '', className: '', sectionName: '' },
                  })),
                  documents: (row["documents."] || []).map((d: any) => ({
                    id: d.id,
                    title: d.title,
                    documentUrl: d.document_url,
                    documentFilename: d.document_filename,
                  })),
                  attendanceRecords: (row["attendance_records."] || []).map((a: any) => ({
                    id: a.id,
                    date: a.date,
                    status: a.status,
                    entryTime: a.entry_time,
                    exitTime: a.exit_time,
                    note: a.note,
                    source: a.source,
                  })),
                  leaveRecords: (row["leave_records."] || []).map((l: any) => ({
                    id: l.id,
                    applyDate: l.apply_date,
                    fromDate: l.from_date,
                    toDate: l.to_date,
                    reason: l.reason,
                    status: l.status,
                    approvedBy: l["approved_by."] ? { firstName: l["approved_by."].first_name, lastName: l["approved_by."].last_name } : null,
                    attachmentUrl: l.attachment_url,
                    attachmentFilename: l.attachment_filename,
                  })),
                  studentIncidents: (row["student_incidents."] || []).map((si: any) => ({
                    id: si.id,
                    description: si.description,
                    date: si.date,
                    totalPointsAssigned: si.total_points_assigned,
                    incidentTypes: (si["incident_types."] || []).map((it: any) => ({
                      id: it.id,
                      title: it.title,
                      point: it.point,
                      isNegative: it.is_negative,
                    })),
                  })),
                  resumeEntries: (row["resume_entries."] || []),
                  classSections: (row["class_sections."] || []).map((cs: any) => ({
                    id: cs.id,
                    className: cs["class_."]?.name || '',
                    sectionName: cs.section?.name || '',
                  })),
                  timelineEntries: (row["timeline_entries."] || []).map((t: any) => ({
                    id: t.id,
                    title: t.title,
                    timelineDate: t.timeline_date,
                    description: t.description,
                    createdBy: t["created_by."]?.name || '',
                    createdOn: t.created_on,
                    active: t.active,
                    visibleTo: t.visible_to,
                    attachmentUrl: t.attachment_url,
                    attachmentFilename: t.attachment_filename,
                    attachmentMimeType: t.attachment_mime_type,
                    attachmentSize: t.attachment_size,
                  })),
                  feesDetail: (row["fees_detail."] || []).map((fd: any) => ({
                    id: fd.id,
                    feeMaster: {
                      id: fd["fee_master."].id,
                      feesType: fd["fee_master."]["fees_type."],
                      amount: fd["fee_master."].amount,
                      dueDate: fd["fee_master."].due_date,
                      feesGroup: fd["fee_master."]["fees_group."],
                    },
                  })),
                  feesDiscountDetail: (row["fees_discount_detail."] || []).map((fdd: any) => ({
                    id: fdd.id,
                    feesDiscount: {
                      id: fdd["fees_discount."].id,
                      name: fdd["fees_discount."].name,
                      discountType: fdd["fees_discount."].discount_type,
                      amount: fdd["fees_discount."].amount,
                      percentage: fdd["fees_discount."].percentage,
                    },
                  })),
                  hostel: row["hostel."] ?? null,
                  transportVehicle: row.transport_vehicle ?? null,
                  pickupPoint: row.pickup_point ?? null,
                  routeList: row["route_list."] ?? null,
                  note: row.note,
                }
                setStudentDetails(formattedStudentDetails)
              }
            }
          } else {
            let staffId = Number(id)
            if (staffId === 0) {
              staffId = Number(localStorage.getItem('userId'))
            }
            if (!isNaN(staffId)) {
              const details = await fetchStaffProfileDetails(staffId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStaffDetails: StaffDetails = {
                  id: row.id,
                  staffId: row.staff_id,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  accountTitle: row.account_title,
                  email: row.email,
                  phone: row.phone,
                  panNumber: row.pan_number,
                  epfNo: row.epf_no,
                  maritalStatus: row.marital_status,
                  gender: row.gender,
                  contractType: row.contract_type,
                  designation: row["designation."] ? { id: row["designation."].id, name: row["designation."].name } : { id: 0, name: "" },
                  role: row["role."] ? { id: row["role."].id, name: row["role."].name } : { id: 0, name: "" },
                  department: row["department."] ? { id: row["department."].id, name: row["department."].name } : { id: 0, name: "" },
                  basicSalary: row.basic_salary,
                  dateOfJoining: row.date_of_joining,
                  dateOfBirth: row.date_of_birth,
                  qrCodeUrl: row.qr_code_url,
                  barCodeUrl: row.bar_code_url,
                  address: row.address,
                  permanentAddress: row.permanent_address,
                  workLocation: row.work_location,
                  note: row.note,
                  bankName: row.bank_name,
                  bankBranchName: row.bank_branch_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  emergencyContact: row.emergency_contact,
                  fatherName: row.father_name,
                  motherName: row.mother_name,
                  qualification: row.qualification,
                  workExperience: row.work_experience,
                  workShift: row.work_shift,
                  facebookUrl: row.facebook_url,
                  twitterUrl: row.twitter_url,
                  instagramUrl: row.instagram_url,
                  linkedinUrl: row.linkedin_url,
                  attachmentUrl: row.attachment_url,
                  maternityLeave: row.maternity_leave,
                  medicalLeave: row.medical_leave,
                  casualLeave: row.casual_leave,
                  sickLeave: row.sick_leave,
                  documents: row.documents || [],
                  attendances: row.attendances || [],
                  leaves: row.leaves || [],
                  payrolls: (row["payrolls."] || []).map((p: any) => ({
                    id: p.id,
                    number: p.number,
                    year: p.year,
                    month: p.month,
                    status: p.status,
                    paymentMode: p.payment_mode,
                    paymentDate: p.payment_date,
                    grossSalary: p.gross_salary,
                    netSalary: p.net_salary,
                    basicSalary: p.basic_salary,
                    tax: p.tax,
                    totalGrossSalary: p.total_gross_salary,
                    totalEarnings: p.total_earnings,
                    totalNetPaid: p.total_net_paid,
                    totalDeductions: p.total_deductions,
                    earnings: (p["earnings."] || []).map((e: any) => ({
                      id: e.id,
                      description: e.description,
                      amount: e.amount,
                    })),
                    deductions: (p["deductions."] || []).map((d: any) => ({
                      id: d.id,
                      description: d.description,
                      amount: d.amount,
                    })),
                  })),
                  ratingCount: row.rating_count,
                  averageRating: row.average_rating || { __class__: '', decimal: '0' }
                }
                setStaffDetails(formattedStaffDetails)
              }
            }
          }
        } else {
          const productRole = localStorage.getItem('productRole')
          if (productRole === 'Super Admin') {
            let staffId = Number(localStorage.getItem('staffId'))
            if (staffId === 0) {
              staffId = Number(localStorage.getItem('userId'))
            }
            if (!isNaN(staffId)) {
              const details = await fetchStaffProfileDetails(staffId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStaffDetails: StaffDetails = {
                  id: row.id,
                  staffId: row.staff_id,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  accountTitle: row.account_title,
                  email: row.email,
                  phone: row.phone,
                  panNumber: row.pan_number,
                  epfNo: row.epf_no,
                  maritalStatus: row.marital_status,
                  gender: row.gender,
                  contractType: row.contract_type,
                  designation: row["designation."] ? { id: row["designation."].id, name: row["designation."].name } : { id: 0, name: "" },
                  role: row["role."] ? { id: row["role."].id, name: row["role."].name } : { id: 0, name: "" },
                  department: row["department."] ? { id: row["department."].id, name: row["department."].name } : { id: 0, name: "" },
                  basicSalary: row.basic_salary,
                  dateOfJoining: row.date_of_joining,
                  dateOfBirth: row.date_of_birth,
                  qrCodeUrl: row.qr_code_url,
                  barCodeUrl: row.bar_code_url,
                  address: row.address,
                  permanentAddress: row.permanent_address,
                  workLocation: row.work_location,
                  note: row.note,
                  bankName: row.bank_name,
                  bankBranchName: row.bank_branch_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  emergencyContact: row.emergency_contact,
                  fatherName: row.father_name,
                  motherName: row.mother_name,
                  qualification: row.qualification,
                  workExperience: row.work_experience,
                  workShift: row.work_shift,
                  facebookUrl: row.facebook_url,
                  twitterUrl: row.twitter_url,
                  instagramUrl: row.instagram_url,
                  linkedinUrl: row.linkedin_url,
                  attachmentUrl: row.attachment_url,
                  maternityLeave: row.maternity_leave,
                  medicalLeave: row.medical_leave,
                  casualLeave: row.casual_leave,
                  sickLeave: row.sick_leave,
                  documents: row.documents || [],
                  attendances: row.attendances || [],
                  leaves: row.leaves || [],
                  payrolls: (row["payrolls."] || []).map((p: any) => ({
                    id: p.id,
                    number: p.number,
                    year: p.year,
                    month: p.month,
                    status: p.status,
                    paymentMode: p.payment_mode,
                    paymentDate: p.payment_date,
                    grossSalary: p.gross_salary,
                    netSalary: p.net_salary,
                    basicSalary: p.basic_salary,
                    tax: p.tax,
                    totalGrossSalary: p.total_gross_salary,
                    totalEarnings: p.total_earnings,
                    totalNetPaid: p.total_net_paid,
                    totalDeductions: p.total_deductions,
                    earnings: (p["earnings."] || []).map((e: any) => ({
                      id: e.id,
                      description: e.description,
                      amount: e.amount,
                    })),
                    deductions: (p["deductions."] || []).map((d: any) => ({
                      id: d.id,
                      description: d.description,
                      amount: d.amount,
                    })),
                  })),
                  ratingCount: row.rating_count,
                  averageRating: row.average_rating || { __class__: '', decimal: '0' }
                }
                setStaffDetails(formattedStaffDetails)
              }
            }
          } else if (productRole === 'Parent') {
            // Use 'student' key from localStorage to support student switching
            let studentId = Number(localStorage.getItem('student'))
            // If no student is selected, try to get from the first available student in students_data
            if (!studentId || isNaN(studentId) || studentId === 0) {
              studentId = Number(localStorage.getItem('studentId')) || 117
            }
            if (!isNaN(studentId)) {
              const details = await fetchStudentProfileDetails(studentId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStudentDetails: StudentDetails = {
                  id: row.id,
                  admissionNo: row.admission_no,
                  rollNumber: row.roll_number,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  dateOfBirth: row.date_of_birth,
                  email: row.email,
                  mobileNumber: row.mobile_number,
                  gender: row.gender,
                  rte: row.rte,
                  bloodGroup: row.blood_group,
                  caste: row.caste,
                  religion: row.religion,
                  status: row.status,
                  admissionDate: row.admission_date,
                  measurementDate: row.measurement_date,
                  height: row.height,
                  weight: row.weight,
                  alumniYear: row.alumni_year,
                  isAlumni: row.is_alumni,
                  totalPoints: row.total_points,
                  totalHoliday: row.total_holiday,
                  totalPresent: row.total_present,
                  totalAbsent: row.total_absent,
                  totalHalfDay: row.total_half_day,
                  totalLate: row.total_late,
                  nationalIdNumber: row.national_id_number,
                  localIdNumber: row.local_id_number,
                  monthlyTransportFee: row.monthly_transport_fee,
                  room: row["room."] ? { id: row["room."].id, name: row["room."].name } : null,
                  hasLibraryCard: row.has_library_card,
                  libraryCardNumber: row.library_card_number,
                  libraryMemberId: row.library_member_id,
                  currentAddress: row.current_address,
                  permanentAddress: row.permanent_address,
                  permanentAddressIsCurrent: row.permanent_address_is_current,
                  guardianAddressIsCurrent: row.guardian_address_is_current,
                  bankName: row.bank_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  barCodeUrl: row.bar_code_url,
                  qrCodeUrl: row.qr_code_url,
                  studentPhotoUrl: row.student_photo_url,
                  studentPhotoFilename: row.student_photo_filename,
                  previousSchoolDetails: row.previous_school_details,
                  feesMonth: row.fees_month,
                  class_: row["class_."] ? { id: row["class_."].id, name: row["class_."].name } : { id: 0, name: "" },
                  section: row["section."] ? { id: row["section."].id, name: row["section."].name } : { id: 0, name: "" },
                  category: row["category."] ? { id: row["category."].id, name: row["category."].name } : { id: 0, name: "" },
                  currentAcademicYear: row["current_academic_year."] ? { id: row["current_academic_year."].id, name: row["current_academic_year."].name } : { id: 0, name: "" },
                  house: row["house."] ? { id: row["house."].id, name: row["house."].name } : null,
                  parents: (row["parents."] || []).map((p: any) => ({
                    id: p.id,
                    guardianName: p.guardian_name,
                    guardianPhone: p.guardian_phone,
                    guardianEmail: p.guardian_email,
                    guardianOccupation: p.guardian_occupation,
                    guardianAddress: p.guardian_address,
                    guardianRelation: p.guardian_relation,
                    guardianPhoto: p.guardian_photo_url,
                    guardianIs: p.guardian_is,
                    fatherName: p.father_name,
                    fatherPhone: p.father_phone,
                    fatherOccupation: p.father_occupation,
                    fatherPhoto: p.father_photo_url,
                    motherName: p.mother_name,
                    motherPhone: p.mother_phone,
                    motherOccupation: p.mother_occupation,
                    motherPhoto: p.mother_photo_url,
                  })),
                  siblings: (row["siblings."] || []).map((s: any) => ({
                    id: s.id,
                    sibling: s["sibling."] ? {
                      id: s["sibling."].id,
                      firstName: s["sibling."].first_name,
                      lastName: s["sibling."].last_name,
                      admissionNo: s["sibling."].admission_no,
                      rollNumber: s["sibling."].roll_number,
                      className: s["sibling."]["class_."]?.name || '',
                      sectionName: s["sibling."].section?.name || '',
                    } : { id: 0, firstName: '', lastName: '', admissionNo: '', rollNumber: '', className: '', sectionName: '' },
                  })),
                  documents: (row["documents."] || []).map((d: any) => ({
                    id: d.id,
                    title: d.title,
                    documentUrl: d.document_url,
                    documentFilename: d.document_filename,
                  })),
                  attendanceRecords: (row["attendance_records."] || []).map((a: any) => ({
                    id: a.id,
                    date: a.date,
                    status: a.status,
                    entryTime: a.entry_time,
                    exitTime: a.exit_time,
                    note: a.note,
                    source: a.source,
                  })),
                  leaveRecords: (row["leave_records."] || []).map((l: any) => ({
                    id: l.id,
                    applyDate: l.apply_date,
                    fromDate: l.from_date,
                    toDate: l.to_date,
                    reason: l.reason,
                    status: l.status,
                    approvedBy: l["approved_by."] ? { firstName: l["approved_by."].first_name, lastName: l["approved_by."].last_name } : null,
                    attachmentUrl: l.attachment_url,
                    attachmentFilename: l.attachment_filename,
                  })),
                  studentIncidents: (row["student_incidents."] || []).map((si: any) => ({
                    id: si.id,
                    description: si.description,
                    date: si.date,
                    totalPointsAssigned: si.total_points_assigned,
                    incidentTypes: (si["incident_types."] || []).map((it: any) => ({
                      id: it.id,
                      title: it.title,
                      point: it.point,
                      isNegative: it.is_negative,
                    })),
                  })),
                  resumeEntries: (row["resume_entries."] || []),
                  classSections: (row["class_sections."] || []).map((cs: any) => ({
                    id: cs.id,
                    className: cs["class_."]?.name || '',
                    sectionName: cs.section?.name || '',
                  })),
                  timelineEntries: (row["timeline_entries."] || []).map((t: any) => ({
                    id: t.id,
                    title: t.title,
                    timelineDate: t.timeline_date,
                    description: t.description,
                    createdBy: t["created_by."]?.name || '',
                    createdOn: t.created_on,
                    active: t.active,
                    visibleTo: t.visible_to,
                    attachmentUrl: t.attachment_url,
                    attachmentFilename: t.attachment_filename,
                    attachmentMimeType: t.attachment_mime_type,
                    attachmentSize: t.attachment_size,
                  })),
                  feesDetail: (row["fees_detail."] || []).map((fd: any) => ({
                    id: fd.id,
                    feeMaster: {
                      id: fd["fee_master."].id,
                      feesType: fd["fee_master."]["fees_type."],
                      amount: fd["fee_master."].amount,
                      dueDate: fd["fee_master."].due_date,
                      feesGroup: fd["fee_master."]["fees_group."],
                    },
                  })),
                  feesDiscountDetail: (row["fees_discount_detail."] || []).map((fdd: any) => ({
                    id: fdd.id,
                    feesDiscount: {
                      id: fdd["fees_discount."].id,
                      name: fdd["fees_discount."].name,
                      discountType: fdd["fees_discount."].discount_type,
                      amount: fdd["fees_discount."].amount,
                      percentage: fdd["fees_discount."].percentage,
                    },
                  })),
                  hostel: row["hostel."] ?? null,
                  transportVehicle: row.transport_vehicle ?? null,
                  pickupPoint: row.pickup_point ?? null,
                  routeList: row["route_list."] ?? null,
                  note: row.note,
                }
                setStudentDetails(formattedStudentDetails)
              }
            }
          } else if (localStorage.getItem('staffId')) {
            let staffId = Number(localStorage.getItem('staffId'))
            if (staffId === 0) {
              staffId = Number(localStorage.getItem('userId'))
            }
            if (!isNaN(staffId)) {
              const details = await fetchStaffProfileDetails(staffId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStaffDetails: StaffDetails = {
                  id: row.id,
                  staffId: row.staff_id,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  accountTitle: row.account_title,
                  email: row.email,
                  phone: row.phone,
                  panNumber: row.pan_number,
                  epfNo: row.epf_no,
                  maritalStatus: row.marital_status,
                  gender: row.gender,
                  contractType: row.contract_type,
                  designation: row["designation."] ? { id: row["designation."].id, name: row["designation."].name } : { id: 0, name: "" },
                  role: row["role."] ? { id: row["role."].id, name: row["role."].name } : { id: 0, name: "" },
                  department: row["department."] ? { id: row["department."].id, name: row["department."].name } : { id: 0, name: "" },
                  basicSalary: row.basic_salary,
                  dateOfJoining: row.date_of_joining,
                  dateOfBirth: row.date_of_birth,
                  qrCodeUrl: row.qr_code_url,
                  barCodeUrl: row.bar_code_url,
                  address: row.address,
                  permanentAddress: row.permanent_address,
                  workLocation: row.work_location,
                  note: row.note,
                  bankName: row.bank_name,
                  bankBranchName: row.bank_branch_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  emergencyContact: row.emergency_contact,
                  fatherName: row.father_name,
                  motherName: row.mother_name,
                  qualification: row.qualification,
                  workExperience: row.work_experience,
                  workShift: row.work_shift,
                  facebookUrl: row.facebook_url,
                  twitterUrl: row.twitter_url,
                  instagramUrl: row.instagram_url,
                  linkedinUrl: row.linkedin_url,
                  attachmentUrl: row.attachment_url,
                  maternityLeave: row.maternity_leave,
                  medicalLeave: row.medical_leave,
                  casualLeave: row.casual_leave,
                  sickLeave: row.sick_leave,
                  documents: row.documents || [],
                  attendances: row.attendances || [],
                  leaves: row.leaves || [],
                  payrolls: (row["payrolls."] || []).map((p: any) => ({
                    id: p.id,
                    number: p.number,
                    year: p.year,
                    month: p.month,
                    status: p.status,
                    paymentMode: p.payment_mode,
                    paymentDate: p.payment_date,
                    grossSalary: p.gross_salary,
                    netSalary: p.net_salary,
                    basicSalary: p.basic_salary,
                    tax: p.tax,
                    totalGrossSalary: p.total_gross_salary,
                    totalEarnings: p.total_earnings,
                    totalNetPaid: p.total_net_paid,
                    totalDeductions: p.total_deductions,
                    earnings: (p["earnings."] || []).map((e: any) => ({
                      id: e.id,
                      description: e.description,
                      amount: e.amount,
                    })),
                    deductions: (p["deductions."] || []).map((d: any) => ({
                      id: d.id,
                      description: d.description,
                      amount: d.amount,
                    })),
                  })),
                  ratingCount: row.rating_count,
                  averageRating: row.average_rating || { __class__: '', decimal: '0' }
                }
                setStaffDetails(formattedStaffDetails)
              }
            }
          } else {
            // Use 'student' key from localStorage to support student switching
            let studentId = Number(localStorage.getItem('student'))
            // Fallback to studentId if 'student' key doesn't exist
            if (!studentId || isNaN(studentId)) {
              studentId = Number(localStorage.getItem('studentId')) || 117
            }
            if (!isNaN(studentId)) {
              const details = await fetchStudentProfileDetails(studentId, { signal: controller.signal })
              if (details && Array.isArray(details) && details.length > 0) {
                const row = details[0]
                const formattedStudentDetails: StudentDetails = {
                  id: row.id,
                  admissionNo: row.admission_no,
                  rollNumber: row.roll_number,
                  firstName: row.first_name,
                  lastName: row.last_name,
                  dateOfBirth: row.date_of_birth,
                  email: row.email,
                  mobileNumber: row.mobile_number,
                  gender: row.gender,
                  rte: row.rte,
                  bloodGroup: row.blood_group,
                  caste: row.caste,
                  religion: row.religion,
                  status: row.status,
                  admissionDate: row.admission_date,
                  measurementDate: row.measurement_date,
                  height: row.height,
                  weight: row.weight,
                  alumniYear: row.alumni_year,
                  isAlumni: row.is_alumni,
                  totalPoints: row.total_points,
                  totalHoliday: row.total_holiday,
                  totalPresent: row.total_present,
                  totalAbsent: row.total_absent,
                  totalHalfDay: row.total_half_day,
                  totalLate: row.total_late,
                  nationalIdNumber: row.national_id_number,
                  localIdNumber: row.local_id_number,
                  monthlyTransportFee: row.monthly_transport_fee,
                  room: row["room."] ? { id: row["room."].id, name: row["room."].name } : null,
                  hasLibraryCard: row.has_library_card,
                  libraryCardNumber: row.library_card_number,
                  libraryMemberId: row.library_member_id,
                  currentAddress: row.current_address,
                  permanentAddress: row.permanent_address,
                  permanentAddressIsCurrent: row.permanent_address_is_current,
                  guardianAddressIsCurrent: row.guardian_address_is_current,
                  bankName: row.bank_name,
                  bankAccountNumber: row.bank_account_number,
                  ifscCode: row.ifsc_code,
                  barCodeUrl: row.bar_code_url,
                  qrCodeUrl: row.qr_code_url,
                  studentPhotoUrl: row.student_photo_url,
                  studentPhotoFilename: row.student_photo_filename,
                  previousSchoolDetails: row.previous_school_details,
                  feesMonth: row.fees_month,
                  class_: row["class_."] ? { id: row["class_."].id, name: row["class_."].name } : { id: 0, name: "" },
                  section: row["section."] ? { id: row["section."].id, name: row["section."].name } : { id: 0, name: "" },
                  category: row["category."] ? { id: row["category."].id, name: row["category."].name } : { id: 0, name: "" },
                  currentAcademicYear: row["current_academic_year."] ? { id: row["current_academic_year."].id, name: row["current_academic_year."].name } : { id: 0, name: "" },
                  house: row["house."] ? { id: row["house."].id, name: row["house."].name } : null,
                  parents: (row["parents."] || []).map((p: any) => ({
                    id: p.id,
                    guardianName: p.guardian_name,
                    guardianPhone: p.guardian_phone,
                    guardianEmail: p.guardian_email,
                    guardianOccupation: p.guardian_occupation,
                    guardianAddress: p.guardian_address,
                    guardianRelation: p.guardian_relation,
                    guardianPhoto: p.guardian_photo_url,
                    guardianIs: p.guardian_is,
                    fatherName: p.father_name,
                    fatherPhone: p.father_phone,
                    fatherOccupation: p.father_occupation,
                    fatherPhoto: p.father_photo_url,
                    motherName: p.mother_name,
                    motherPhone: p.mother_phone,
                    motherOccupation: p.mother_occupation,
                    motherPhoto: p.mother_photo_url,
                  })),
                  siblings: (row["siblings."] || []).map((s: any) => ({
                    id: s.id,
                    sibling: s["sibling."] ? {
                      id: s["sibling."].id,
                      firstName: s["sibling."].first_name,
                      lastName: s["sibling."].last_name,
                      admissionNo: s["sibling."].admission_no,
                      rollNumber: s["sibling."].roll_number,
                      className: s["sibling."]["class_."]?.name || '',
                      sectionName: s["sibling."].section?.name || '',
                    } : { id: 0, firstName: '', lastName: '', admissionNo: '', rollNumber: '', className: '', sectionName: '' },
                  })),
                  documents: (row["documents."] || []).map((d: any) => ({
                    id: d.id,
                    title: d.title,
                    documentUrl: d.document_url,
                    documentFilename: d.document_filename,
                  })),
                  attendanceRecords: (row["attendance_records."] || []).map((a: any) => ({
                    id: a.id,
                    date: a.date,
                    status: a.status,
                    entryTime: a.entry_time,
                    exitTime: a.exit_time,
                    note: a.note,
                    source: a.source,
                  })),
                  leaveRecords: (row["leave_records."] || []).map((l: any) => ({
                    id: l.id,
                    applyDate: l.apply_date,
                    fromDate: l.from_date,
                    toDate: l.to_date,
                    reason: l.reason,
                    status: l.status,
                    approvedBy: l["approved_by."] ? { firstName: l["approved_by."].first_name, lastName: l["approved_by."].last_name } : null,
                    attachmentUrl: l.attachment_url,
                    attachmentFilename: l.attachment_filename,
                  })),
                  studentIncidents: (row["student_incidents."] || []).map((si: any) => ({
                    id: si.id,
                    description: si.description,
                    date: si.date,
                    totalPointsAssigned: si.total_points_assigned,
                    incidentTypes: (si["incident_types."] || []).map((it: any) => ({
                      id: it.id,
                      title: it.title,
                      point: it.point,
                      isNegative: it.is_negative,
                    })),
                  })),
                  resumeEntries: (row["resume_entries."] || []),
                  classSections: (row["class_sections."] || []).map((cs: any) => ({
                    id: cs.id,
                    className: cs["class_."]?.name || '',
                    sectionName: cs.section?.name || '',
                  })),
                  timelineEntries: (row["timeline_entries."] || []).map((t: any) => ({
                    id: t.id,
                    title: t.title,
                    timelineDate: t.timeline_date,
                    description: t.description,
                    createdBy: t["created_by."]?.name || '',
                    createdOn: t.created_on,
                    active: t.active,
                    visibleTo: t.visible_to,
                    attachmentUrl: t.attachment_url,
                    attachmentFilename: t.attachment_filename,
                    attachmentMimeType: t.attachment_mime_type,
                    attachmentSize: t.attachment_size,
                  })),
                  feesDetail: (row["fees_detail."] || []).map((fd: any) => ({
                    id: fd.id,
                    feeMaster: {
                      id: fd["fee_master."].id,
                      feesType: fd["fee_master."]["fees_type."],
                      amount: fd["fee_master."].amount,
                      dueDate: fd["fee_master."].due_date,
                      feesGroup: fd["fee_master."]["fees_group."],
                    },
                  })),
                  feesDiscountDetail: (row["fees_discount_detail."] || []).map((fdd: any) => ({
                    id: fdd.id,
                    feesDiscount: {
                      id: fdd["fees_discount."].id,
                      name: fdd["fees_discount."].name,
                      discountType: fdd["fees_discount."].discount_type,
                      amount: fdd["fees_discount."].amount,
                      percentage: fdd["fees_discount."].percentage,
                    },
                  })),
                  hostel: row["hostel."] ?? null,
                  transportVehicle: row.transport_vehicle ?? null,
                  pickupPoint: row.pickup_point ?? null,
                  routeList: row["route_list."] ?? null,
                  note: row.note,
                }
                setStudentDetails(formattedStudentDetails)
              }
            }
          }
        }
      } catch (error: any) {
        if (error?.name === 'AbortError') {
          console.error('Fetch aborted')
        } else {
          console.error('Error fetching profile details:', error)
        }
      }
    }

    getUserDetails()
    return () => controller.abort()
  }, [searchParams, refreshKey])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-4 mx-auto">
      <div className="w-full">
        <ProfileCard staffDetails={staffDetails} studentDetails={studentDetails}  />
      </div>
      <div className="w-full">
        <ProfileTab staffDetails={staffDetails} studentDetails={studentDetails} />
      </div>
    </div>
  )
}

export default UserProfile