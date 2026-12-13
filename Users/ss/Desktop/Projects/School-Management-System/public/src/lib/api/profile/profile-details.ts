import { trytonApiCall } from "@/lib/utils";

export async function fetchStaffProfileDetails(staffId: number, options?: RequestInit) {
    const body = {
        "id": 304,
        "method": "model.school.staff.search_read",
        "params": [
            [
                ["id", "=", staffId]
            ],
            0,
            50,
            null,
            [
                "id",
                "staff_id",
                "first_name",
                "last_name",
                "role.name",
                "designation.name",
                "department.name",
                "epf_no",
                "basic_salary",
                "contract_type",
                "work_shift",
                "work_location",
                "date_of_joining",
                "phone",
                "emergency_contact",
                "email",
                "gender",
                "date_of_birth",
                "marital_status",
                "father_name",
                "mother_name",
                "qualification",
                "work_experience",
                "pan_number",
                "address",
                "permanent_address",
                "account_title",
                "bank_name",
                "bank_branch_name",
                "bank_account_number",
                "ifsc_code",
                "facebook_url",
                "twitter_url",
                "linkedin_url",
                "instagram_url",
                "attachment_url",
                "qr_code_url",
                "bar_code_url",
                "note",
                "medical_leave",
                "casual_leave",
                "maternity_leave",
                "sick_leave",
                "payrolls.id",
                "payrolls.number",
                "payrolls.payment_date",
                "payrolls.month",
                "payrolls.year",
                "payrolls.status",
                "payrolls.payment_mode",
                "payrolls.basic_salary",
                "payrolls.gross_salary",
                "payrolls.net_salary",
                "payrolls.tax",
                "total_net_paid",
                "total_gross_salary",
                "total_earnings",
                "total_deductions",
                "payrolls.earnings.description",
                "payrolls.earnings.amount",
                "payrolls.deductions.description",
                "payrolls.deductions.amount",
                "attendances.id",
                "attendances.date",
                "attendances.status",
                "attendances.entry_time",
                "attendances.exit_time",
                "attendances.source",
                "attendances.note",
                "attendances.total_present",
                "attendances.total_late",
                "attendances.total_absent",
                "attendances.total_half_day",
                "attendances.total_holiday",
                "attendances.total_half_day_second_shift",
                "leaves.id",
                "leaves.apply_date",
                "leaves.leave_type.name",
                "leaves.leave_from",
                "leaves.leave_to",
                "leaves.days",
                "leaves.reason",
                "leaves.note",
                "leaves.status",
                "leaves.created_by",
                "leaves.attachment_url",
                "leaves.attachment_filename",
                "leaves.document_upload_filename",
                "leaves.medical_leave_used",
                "leaves.medical_leave_available",
                "leaves.casual_leave_used",
                "leaves.casual_leave_available",
                "leaves.maternity_leave_used",
                "leaves.maternity_leave_available",
                "documents.id",
                "documents.title",
                "documents.attachment_url",
                "documents.attachment_filename",
                "documents.created_by",
                "average_rating",
                "rating_count"
            ],
            {}
        ],
        "jsonrpc": "2.0"
    }

    const response = await trytonApiCall(body);

    return response;
}

export async function fetchStudentProfileDetails(studentId: number, options?: RequestInit) {
    const body = {
        "id": 305,
        "method": "model.school.student.search_read",
        "params": [
            [
                ["id", "=", studentId]
            ],
            0,
            50,
            null,
            [
                "id",
                "admission_no",
                "roll_number",
                "first_name",
                "last_name",
                "class_.name",
                "section.name",
                "current_academic_year.name",
                "gender",
                "category.name",
                "religion",
                "caste",
                "mobile_number",
                "email",
                "admission_date",
                "student_photo_url",
                "student_photo_filename",
                "blood_group",
                "house.name",
                "height",
                "weight",
                "measurement_date",
                "has_library_card",
                "library_card_number",
                "library_member_id",
                "total_points",
                "pickup_point",
                "route_list.name",
                "transport_vehicle",
                "monthly_transport_fee",
                "fees_month",
                "hostel.name",
                "room.name",
                "is_alumni",
                "alumni_year",
                "current_address",
                "permanent_address",
                "guardian_address_is_current",
                "permanent_address_is_current",
                "bank_account_number",
                "bank_name",
                "ifsc_code",
                "national_id_number",
                "local_id_number",
                "rte",
                "previous_school_details",
                "note",
                "qr_code_url",
                "bar_code_url",
                "status",
                "total_present",
                "total_late",
                "total_absent",
                "total_half_day",
                "total_holiday",
                "parents.id",
                "parents.guardian_name",
                "parents.guardian_phone",
                "parents.guardian_email",
                "parents.guardian_occupation",
                "parents.guardian_address",
                "parents.guardian_relation",
                "parents.guardian_is",
                "student_incidents.id",
                "student_incidents.date",
                "student_incidents.description",
                "student_incidents.total_points_assigned",
                "student_incidents.incident_types.id",
                "student_incidents.incident_types.title",
                "student_incidents.incident_types.point",
                "student_incidents.incident_types.is_negative",
                "documents.id",
                "documents.title",
                "documents.document_url",
                "documents.document_filename",
                "resume_entries.id",
                "resume_entries.section_type",
                "resume_entries.institute",
                "resume_entries.designation",
                "resume_entries.year",
                "resume_entries.location",
                "resume_entries.course",
                "resume_entries.university",
                "resume_entries.skill_category",
                "resume_entries.name",
                "resume_entries.relation",
                "resume_entries.age",
                "resume_entries.profession",
                "resume_entries.contact",
                "resume_entries.details",
                "resume_entries.about",
                "siblings.first_name",
                "siblings.last_name",
                "siblings.admission_no",
                "siblings.roll_number",
                "siblings.class_.name",
                "siblings.section.name",
                "class_sections.id",
                "class_sections.class_.name",
                "class_sections.section.name",
                "fees_detail.id",
                "fees_detail.fee_master.id",
                "fees_detail.fee_master.fees_type.name",
                "fees_detail.fee_master.amount",
                "fees_detail.fee_master.due_date",
                "fees_detail.fee_master.fees_group.name",
                "fees_discount_detail.id",
                "fees_discount_detail.fees_discount.id",
                "fees_discount_detail.fees_discount.name",
                "fees_discount_detail.fees_discount.discount_type",
                "fees_discount_detail.fees_discount.amount",
                "fees_discount_detail.fees_discount.percentage",
                "timeline_entries.id",
                "timeline_entries.title",
                "timeline_entries.timeline_date",
                "timeline_entries.description",
                "timeline_entries.created_by.name",
                "timeline_entries.created_on",
                "timeline_entries.active",
                "timeline_entries.visible_to",
                "timeline_entries.attachment_url",
                "timeline_entries.attachment_filename",
                "timeline_entries.attachment_mime_type",
                "timeline_entries.attachment_size",
                "attendance_records.id",
                "attendance_records.date",
                "attendance_records.status",
                "attendance_records.entry_time",
                "attendance_records.exit_time",
                "attendance_records.note",
                "attendance_records.source",
                "leave_records.id",
                "leave_records.apply_date",
                "leave_records.from_date",
                "leave_records.to_date",
                "leave_records.reason",
                "leave_records.status",
                "leave_records.approved_by.name",
                "leave_records.approved_by.name",
                "leave_records.attachment_url",
                "leave_records.attachment_filename",
                "date_of_birth",
                "parents.father_name",
                "parents.father_phone",
                "parents.father_occupation",
                "parents.mother_name",
                "parents.mother_phone",
                "parents.mother_occupation",
                "parents.father_photo_url",
                "parents.mother_photo_url",
                "parents.guardian_photo_url"
            ],
            {}
        ],
        "jsonrpc": "2.0"
    }

    const response = await trytonApiCall(body);

    // Store the data (e.g., in localStorage or a state management store)
    // Example using localStorage for persistence across sessions:
    if (response.result && response.result.length > 0) {
        const studentData = response.result[0];
        localStorage.setItem(`student_${studentId}`, JSON.stringify(studentData));
    }

    return response;
}

export async function fetchStudentResumePdf(studentId: number) {
    const body = {
        method: "model.school.student.resume.service.generate_resume_pdf",
        params: [studentId, {}],
        id: 1,
        jsonrpc: "2.0"
    };

    const response = await trytonApiCall(body);
    return response;
}

export function downloadPdf(base64Data: string, filename: string = "resume.pdf") {
    if (!base64Data) {
        console.error("No base64 PDF data provided");
        return;
    }

    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: "application/pdf" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
}

export async function downloadStudentResume(studentId: number) {
    const response = await fetchStudentResumePdf(studentId);
    
    if (response?.pdf_data?.base64) {
        downloadPdf(response.pdf_data.base64, response.filename || "resume.pdf");
    } else {
        console.error("Failed to fetch resume PDF data");
    }
}