import { getCurrentTenantId, trytonApiCall } from "@/lib/utils";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Extend jsPDF type to include lastAutoTable from jspdf-autotable
declare module 'jspdf' {
  interface jsPDF {
    lastAutoTable?: { finalY: number };
  }
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString("en-GB");
}

function formatTrytonDate(date: any): string {
  if (typeof date === "string") {
    return formatDate(date);
  }
  if (
    typeof date === "object" &&
    date?.__class__ === "date" &&
    date.year &&
    date.month &&
    date.day
  ) {
    const dd = String(date.day).padStart(2, "0");
    const mm = String(date.month).padStart(2, "0");
    return `${dd}/${mm}/${date.year}`;
  }
  return "";
}

function formatDateOrDOB(date: any): string {
  if (!date) return 'N/A';
  return formatTrytonDate(date);
}

function formatBoolean(value: any): string {
  if (value === null || value === undefined || value === false || value === 'false' || value === 'No' || value === 0) return 'No';
  return 'Yes';
}

function formatMoney(amount: any): string {
  // Handle Decimal objects from Tryton
  const num = parseFloat((amount?.decimal || amount || 0).toString());
  return `₹${isNaN(num) ? '0.00' : num.toFixed(2)}`;
}

function formatPhoto(url: string | null): string {
  return url ? 'Photo Available' : 'No Photo';
}

function getValueOrNA(value: any, formatter?: (v: any) => string): string {
  if (value === null || value === undefined || value === '') return 'N/A';
  return formatter ? formatter(value) : String(value);
}

function firstDefined<T = any>(...values: T[]): T | '' {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== '') return v as T;
  }
  return '' as any;
}

export async function fetchStudentProfileDetailsSlim(studentId: number, options?: RequestInit) {
  const tenantId = getCurrentTenantId() ?? null;
  const domain: any[] = tenantId
    ? ["AND", ["id", "=", studentId], ["tenant", "=", Number(tenantId)]]
    : [["id", "=", studentId]];

  const body = {
    "id": 306,
    "method": "model.school.student.search_read",
    "params": [
      domain,
      0,
      50,
      null,
      [
        "id",
        "first_name",  // Added for PDF header
        "last_name",   // Added for PDF header
        "admission_no",
        "roll_number",
        "class_.name",
        "section.name",
        "admission_date",
        "date_of_birth",
        "category.name",
        "mobile_number",
        "caste",
        "religion",
        "email",
        "blood_group",
        "note",
        "status",
        "rte",
        "is_alumni",
        "alumni_year",
        "current_address",
        "permanent_address",
        "guardian_address_is_current",
        "permanent_address_is_current",
        "parents.father_name",
        "parents.father_phone",
        "parents.father_occupation",
        "parents.father_photo_url",
        "parents.mother_name",
        "parents.mother_phone",
        "parents.mother_occupation",
        "parents.mother_photo_url",
        "parents.guardian_name",
        "parents.guardian_email",
        "parents.guardian_relation",
        "parents.guardian_phone",
        "parents.guardian_occupation",
        "parents.guardian_photo_url",
        "pickup_point",
        "route_list.name",
        "transport_vehicle",
        "monthly_transport_fee",
        "hostel.name",
        "room.name",
        "house.name",
        "height",
        "weight",
        "measurement_date",
        "previous_school_details",
        "national_id_number",
        "local_id_number",
        "bank_account_number",
        "bank_name",
        "ifsc_code"
      ],
      {}
    ],
    "jsonrpc": "2.0"
  };

  const response = await trytonApiCall(body);

  return response;
}

export async function downloadStudentProfilePDF(studentId: number) {
  try {
    const response = await fetchStudentProfileDetailsSlim(studentId);

    // Fixed: Robustly handle direct array or { result: [...] } response
    const data = Array.isArray(response) ? response : response?.result || [];
    if (!data || data.length === 0) {
      console.error('No student data found');
      throw new Error('No student data found');
    }

    const student = data[0];
    // Fixed: Use correct key for parents (with dot from sample response)
    const parentInfo = Array.isArray(student['parents.']) ? student['parents.'][0] || {} : {};

    // Build student name for header (fallback if names missing)
    const studentName = `${(student.first_name || '')} ${(student.last_name || '')}`.trim() || `ID: ${student.id}`;

    const doc = new jsPDF();
    let y = 20;

    // Title with student name
    doc.setFontSize(18);
    doc.text(`Student Profile - ${studentName}`, 14, y);
    y += 15;

    // Basic Details
    doc.setFontSize(14);
    doc.text('Basic Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['Admission No.', getValueOrNA(student.admission_no)],
        ['Roll Number', getValueOrNA(student.roll_number)],
        ['Class', getValueOrNA(firstDefined(
          student['class_.name'],
          student['class_.']?.name,
          student.class?.name
        ))],
        ['Section', getValueOrNA(firstDefined(
          student['section.name'],
          student['section.']?.name,
          student.section?.name
        ))],
        ['Admission Date', formatDateOrDOB(student.admission_date)],
        ['Date Of Birth', formatDateOrDOB(student.date_of_birth)],
        ['Category', getValueOrNA(firstDefined(
          student['category.name'],
          student['category.']?.name,
          student.category?.name
        ))],
        ['Mobile Number', getValueOrNA(student.mobile_number)],
        ['Caste', getValueOrNA(student.caste)],
        ['Religion', getValueOrNA(student.religion)],
        ['Email', getValueOrNA(student.email)],
        ['Blood Group', getValueOrNA(student.blood_group)],
        ['Note', getValueOrNA(student.note)],
        ['Status', getValueOrNA(student.status)],
        ['RTE', formatBoolean(student.rte)],
        ['Alumni', formatBoolean(student.is_alumni)],
        ['Alumni Year', getValueOrNA(student.alumni_year)],
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 10;

    // Address Details
    doc.setFontSize(14);
    doc.text('Address Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['Current Address', getValueOrNA(student.current_address)],
        ['Permanent Address', getValueOrNA(student.permanent_address)],
        ['Guardian Address is Current', formatBoolean(student.guardian_address_is_current)],
        ['Permanent Address is Current', formatBoolean(student.permanent_address_is_current)],
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 10;

    // Parent Guardian Details
    doc.setFontSize(14);
    doc.text('Parent Guardian Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['Father Information', ''],
        ['Father Name', getValueOrNA(parentInfo.father_name)],
        ['Father Phone', getValueOrNA(parentInfo.father_phone)],
        ['Father Occupation', getValueOrNA(parentInfo.father_occupation)],
        ['Father Photo', formatPhoto(parentInfo.father_photo_url)],
        ['Mother Information', ''],
        ['Mother Name', getValueOrNA(parentInfo.mother_name)],
        ['Mother Phone', getValueOrNA(parentInfo.mother_phone)],
        ['Mother Occupation', getValueOrNA(parentInfo.mother_occupation)],
        ['Mother Photo', formatPhoto(parentInfo.mother_photo_url)],
        ['Guardian Information', ''],
        ['Guardian Name', getValueOrNA(parentInfo.guardian_name)],
        ['Guardian Email', getValueOrNA(parentInfo.guardian_email)],
        ['Guardian Relation', getValueOrNA(parentInfo.guardian_relation)],
        ['Guardian Phone', getValueOrNA(parentInfo.guardian_phone)],
        ['Guardian Occupation', getValueOrNA(parentInfo.guardian_occupation)],
        ['Guardian Photo', formatPhoto(parentInfo.guardian_photo_url)],
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0 && (data.row.index === 0 || data.row.index === 5 || data.row.index === 10)) {
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 10;

    // Transport Details
    doc.setFontSize(14);
    doc.text('Transport Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['Pick-up Point', getValueOrNA(student.pickup_point)],
        ['Route', getValueOrNA(firstDefined(
          student['route_list.name'],
          student['route_list.']?.name,
          student.route_list?.name
        ))],
        ['Vehicle Number', getValueOrNA(student.transport_vehicle)],
        ['Monthly Transport Fee', formatMoney(student.monthly_transport_fee)],  // Now handles Decimal
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 10;

    // Hostel Details
    doc.setFontSize(14);
    doc.text('Hostel Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['Hostel', getValueOrNA(firstDefined(
          student['hostel.name'],
          student['hostel.']?.name,
          student.hostel?.name
        ))],
        ['Room No.', getValueOrNA(firstDefined(
          student['room.name'],
          student['room.']?.name,
          student.room?.name
        ))],
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
    });

    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 10;

    // Miscellaneous Details
    doc.setFontSize(14);
    doc.text('Miscellaneous Details', 14, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Field', 'Value']],
      body: [
        ['House', getValueOrNA(firstDefined(
          student['house.name'],
          student['house.']?.name,
          student.house?.name
        ))],
        ['Height (cm)', getValueOrNA(student.height)],
        ['Weight (kg)', getValueOrNA(student.weight)],
        ['Measurement Date', formatDateOrDOB(student.measurement_date)],
        ['Previous School Details', getValueOrNA(student.previous_school_details)],
        ['National Identification Number', getValueOrNA(student.national_id_number)],
        ['Local Identification Number', getValueOrNA(student.local_id_number)],
        ['Bank Account Number', getValueOrNA(student.bank_account_number)],
        ['Bank Name', getValueOrNA(student.bank_name)],
        ['IFSC Code', getValueOrNA(student.ifsc_code)],
      ],
      theme: 'grid',
      styles: { cellPadding: 3, fontSize: 10 },
      headStyles: { fillColor: [200, 200, 200] },
      margin: { left: 14, right: 14 },
    });

    // Force download using Blob and anchor element for reliability
    const pdfOutput = doc.output('blob');
    const blob = new Blob([pdfOutput], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student_profile_${studentId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

  } catch (err) {
    console.error('PDF generation failed:', err);
    // Optionally, show a user-friendly error (e.g., via toast)
    alert('Failed to generate PDF. Please try again.');
    throw err; // Re-throw if needed for further handling
  }
}