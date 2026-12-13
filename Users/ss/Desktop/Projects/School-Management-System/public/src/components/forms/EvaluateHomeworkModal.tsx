"use client";
import React, { useState, useEffect } from "react";
// import React from "react";
import toast from "react-hot-toast";

import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { fetchHomeworkForEvaluation, bulkEvaluateHomework } from "@/lib/api/homework/homework";
import type { HomeworkEvaluationResponse, StudentSubmissionForEvaluation, BulkEvaluationItem } from "@/lib/api/homework/homework";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { trytonApiCall, formatDate } from "@/lib/utils";

// Helper to format Tryton date object { __class__: 'date', year, month, day }
function formatTrytonDate(obj: any): string {
  if (obj && typeof obj === "object" && obj.__class__ === "date") {
    const y = obj.year;
    const m = obj.month < 10 ? `0${obj.month}` : obj.month;
    const d = obj.day < 10 ? `0${obj.day}` : obj.day;
    return `${y}-${m}-${d}`;
  }
  return "-";
}

// Helper to format Tryton decimal object { __class__: 'Decimal', decimal }
function formatTrytonDecimal(obj: any): string {
  if (obj && typeof obj === "object" && obj.__class__ === "Decimal") {
    return obj.decimal;
  }
  return obj ? String(obj) : "-";
}

// Custom function to fetch students by class and section with status filter
async function fetchActiveStudentsByClassAndSection(classId: number, sectionId: number): Promise<any> {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.student.search_read",
    id: 1,
    params: [
      [
        ["status", "=", "active"],
        ["class_sections.class_", "=", classId],
        ["class_sections.section", "=", sectionId]
      ],
      0,
      10,
      null,
      [
        "id",
        "admission_no",
        "first_name",
        "last_name",
        "roll_number",
        "class_",
        "section",
        "gender",
        "date_of_birth",
        "category",
        "mobile_number",
        "status",
        "email"
      ],
      {}
    ]
  };

  return trytonApiCall(body);
}

interface Student {
  id: number;
  name: string;
  admissionNumber?: string;
  message?: string;
  attachment_url?: string | null;
  attachment_filename?: string | null;
  marks?: number;
  note?: string;
  status?: string;
  _submitted?: boolean;
  submission?: StudentSubmissionForEvaluation;
}

// interface HomeworkEvaluationData {
//   id: number;
//   class: string;
//   section: string;
//   subjectGroup: string;
//   subject: string;
//   homeworkDate: string;
//   submissionDate: string;
//   evaluationDate: string;
//   createdBy: string;
//   totalMarks: number;
//   description: string;
//   students: Student[];
// }

interface EvaluateHomeworkModalProps {
  isOpen: boolean;
  onClose: () => void;
  homeworkId: number | null;
  onEvaluationSaved?: () => void;
}

const EvaluateHomeworkModal: React.FC<EvaluateHomeworkModalProps> = ({
  isOpen,
  onClose,
  homeworkId,
  onEvaluationSaved
}) => {
  // State for modal UI
  const [evaluationDate, setEvaluationDate] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [summary, setSummary] = useState<any>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [evaluationData, setEvaluationData] = useState<HomeworkEvaluationResponse | null>(null);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);
  const [selectedStudentsForBulk, setSelectedStudentsForBulk] = useState<Set<number>>(new Set());

  // Fetch homework evaluation data (homework + student submissions)
  const fetchEvaluationData = async (homeworkId: number) => {
    setLoadingEvaluation(true);
    try {
      const data = await fetchHomeworkForEvaluation(homeworkId);
      setEvaluationData(data);
      return data;
    } catch (error) {
      console.error("Error fetching homework evaluation data:", error);
      toast.custom((t) => (
        <Toast type="error" message="Failed to fetch homework evaluation data" onClose={() => toast.dismiss(t.id)} />
      ));
      return null;
    } finally {
      setLoadingEvaluation(false);
    }
  };

  // Transform evaluation data to students format
  const transformEvaluationDataToStudents = (data: HomeworkEvaluationResponse): Student[] => {
    return data.student_submissions.map(submission => ({
      id: submission.student_id,
      name: submission.student_name,
      admissionNumber: submission.admission_no,
      message: submission.has_submission ? "Submitted" : "Not submitted",
      attachment_url: submission.submitted_file_url,
      attachment_filename: submission.submitted_filename,
      marks: submission.marks_obtained ? parseFloat(submission.marks_obtained.decimal) : undefined,
      note: submission.remarks || "",
      status: submission.status,
      _submitted: submission.has_submission,
      submission: submission
    }));
  };

  // Handle multi-select checkbox toggle
  const handleStudentSelect = (studentId: number) => {
    setSelectedStudentsForBulk(prev => {
      const newSet = new Set(prev);
      if (newSet.has(studentId)) {
        newSet.delete(studentId);
      } else {
        newSet.add(studentId);
      }
      return newSet;
    });
  };

  // Select all students
  const handleSelectAll = () => {
    if (selectedStudentsForBulk.size === students.length) {
      setSelectedStudentsForBulk(new Set());
    } else {
      setSelectedStudentsForBulk(new Set(students.map(s => s.id)));
    }
  };

  // Check if student is selected for bulk operation
  const isStudentSelected = (studentId: number) => {
    return selectedStudentsForBulk.has(studentId);
  };

  // Handle save functionality
  const handleSave = async () => {
    if (!evaluationDate) {
      toast.custom((t) => (
        <Toast type="error" message="Please select an evaluation date" onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    // Get students to evaluate (either selected for bulk or single selected)
    const studentsToEvaluate = selectedStudentsForBulk.size > 0 
      ? students.filter(s => selectedStudentsForBulk.has(s.id))
      : selectedStudentId 
        ? students.filter(s => s.id === selectedStudentId)
        : [];

    if (studentsToEvaluate.length === 0) {
      toast.custom((t) => (
        <Toast type="error" message="Please select at least one student to evaluate" onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    // Validate that all selected students have marks
    const studentsWithoutMarks = studentsToEvaluate.filter(s => s.marks === undefined || s.marks === null);
    if (studentsWithoutMarks.length > 0) {
      toast.custom((t) => (
        <Toast type="error" message={`Please enter marks for: ${studentsWithoutMarks.map(s => s.name).join(', ')}`} onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    setSaving(true);
    try {
      // Prepare bulk evaluation data
      const evaluationData: BulkEvaluationItem[] = studentsToEvaluate.map(student => ({
        student_id: student.id,
        marks_obtained: student.marks!,
        remarks: student.note || ""
      }));

      // Call bulk evaluate homework API
      await bulkEvaluateHomework(homeworkId!, evaluationData, evaluationDate);
      
      // Update all evaluated students' state
      setStudents((prev) =>
        prev.map((s) => {
          const evaluatedStudent = studentsToEvaluate.find(es => es.id === s.id);
          if (evaluatedStudent) {
            return {
              ...s,
              status: "evaluated",
              marks: evaluatedStudent.marks,
              note: evaluatedStudent.note,
              _submitted: true
            };
          }
          return s;
        })
      );

      // Clear selections
      setSelectedStudentsForBulk(new Set());
      setSelectedStudentId(null);
      onClose();
      toast.custom((t) => (
        <Toast type="success" message={`Homework evaluation saved successfully for ${studentsToEvaluate.length} student(s)`} onClose={() => toast.dismiss(t.id)} />
      ));
      if (onEvaluationSaved) {
        onEvaluationSaved();
      }
    } catch (error) {
      console.error("Error saving homework evaluation:", error);
      toast.custom((t) => (
        <Toast type="error" message="Failed to save homework evaluation" onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (isOpen && homeworkId) {
      setLoadingSummary(true);
      fetchEvaluationData(homeworkId)
        .then((data) => {
          if (data) {
            console.log("Fetched evaluation data:", data);
            setSummary(data.homework);
            const studentsList = transformEvaluationDataToStudents(data);
            setStudents(studentsList);
          } else {
            setSummary(null);
            setStudents([]);
          }
        })
        .catch((error: unknown) => {
          console.error("Error fetching homework evaluation data:", error);
          setSummary(null);
          setStudents([]);
        })
        .finally(() => setLoadingSummary(false));
    }
  }, [isOpen, homeworkId]);



  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
      <div
        className="bg-white w-[80vw] h-[80vh] flex flex-col rounded-lg"
        style={{ overflow: "hidden", padding: "0", maxWidth: "none", boxShadow: "none" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-3 pb-2 border-b border-gray-200">
          <h2 className="text-2xl font-semibold">Evaluate Homework</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">
            ×
          </button>
        </div>
        <div className="flex-1 flex flex-row min-h-0">
          {/* Left: Student Table */}
          <div className="flex-1 min-w-0 px-6 py-4 flex flex-col overflow-auto">
            {loadingEvaluation && (
              <div className="mb-4 text-center text-gray-500">
                Loading homework evaluation data...
              </div>
            )}
            <table className="w-full mb-4 text-base">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 w-12">
                    <input
                      type="checkbox"
                      checked={selectedStudentsForBulk.size === students.length && students.length > 0}
                      onChange={handleSelectAll}
                      className="rounded"
                    />
                  </th>
                  <th className="text-left py-2">
                    Student Name <span className="text-red-500">*</span>
                  </th>
                  <th className="text-left py-2">Message</th>
                  <th className="text-left py-2">Uploaded Documents</th>
                  <th className="text-left py-2 w-40">Marks ({summary?.max_marks?.decimal || "N/A"})</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student, idx) => (
                  <React.Fragment key={student.id}>
                    <tr className={`border-b border-gray-200 align-top}`}>
                      <td className="py-3 align-middle">
                        <input
                          type="checkbox"
                          checked={isStudentSelected(student.id)}
                          onChange={() => handleStudentSelect(student.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="py-3 align-middle">
                        {student.name} ({student.admissionNumber})
                      </td>
                      <td className="py-3 align-middle">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          student.status === 'submitted' ? 'bg-green-100 text-green-800' :
                          student.status === 'evaluated' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {student.status === 'submitted' ? 'Submitted' :
                           student.status === 'evaluated' ? 'Evaluated' :
                           'Not Submitted'}
                        </span>
                      </td>
                      <td className="py-3 align-middle">
                        {student.attachment_url && student.attachment_filename ? (
                          <a
                            href={student.attachment_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-800 underline break-all"
                          >
                            {student.attachment_filename}
                          </a>
                        ) : (
                          <span className="text-gray-500">No document attached</span>
                        )}
                      </td>
                      <td className="py-3 align-middle">
                        <input
                          className="border border-gray-200 rounded px-2 py-1 w-full"
                          type="number"
                          placeholder="Marks"
                          title="Marks"
                          value={student.marks === undefined ? "" : student.marks}
                          onChange={(e) => {
                            const newStudents = [...students];
                            newStudents[idx].marks = e.target.value === "" ? undefined : Number(e.target.value);
                            setStudents(newStudents);
                          }}
                        />
                      </td>
                    </tr>
                    <tr className={`border-b border-gray-200`}>
                      <td colSpan={3} className="pt-0 pb-4 self-end">
                        <input
                          className="border border-gray-200 rounded px-2 py-2 w-full mt-1"
                          placeholder="Note"
                          title="Note"
                          value={student.note || ""}
                          onChange={(e) => {
                            const newStudents = [...students];
                            newStudents[idx].note = e.target.value;
                            setStudents(newStudents);
                          }}
                        />
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            {/* Evaluation Date and Save at bottom left, with border at bottom */}
            <div
              className="mt-auto w-full border-t border-gray-200 flex items-center 
              justify-between pt-4 pb-4 bg-white"
            >
              <div className="flex items-center gap-2">
                <label className="font-medium">
                  Evaluation Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  className="border rounded px-2 py-1"
                  value={evaluationDate}
                  onChange={(e) => setEvaluationDate(e.target.value)}
                  placeholder="Evaluation Date"
                  title="Evaluation Date"
                  style={{ minWidth: 140 }}
                />
              </div>
              <Button
                bgColor="bg-[#003CBD]"
                textColor="text-white"
                onClick={handleSave}
                className="px-6"
                disabled={saving || (selectedStudentsForBulk.size === 0 && !selectedStudentId)}
              >
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
          {/* Right: Summary */}
          <div className="w-full md:w-[350px] bg-gray-50 p-6 border-l border-gray-200 min-h-full">
            <h3 className="text-base font-semibold mb-2">Summary</h3>
            <hr className="mb-2" />
            <div className="text-sm space-y-2">
              {loadingSummary ? (
                <div>Loading...</div>
              ) : summary ? (
                <>
                  <div>
                    <span className="font-medium">Homework Date:</span> {summary.homework_date}
                  </div>
                  <div>
                    <span className="font-medium">Submission Date:</span> {summary.submission_date}
                  </div>
                  <div>
                    <span className="font-medium">Evaluation Date:</span> {summary.evaluation_date}
                  </div>
                  <div>
                    <span className="font-medium">Created By:</span> {summary.created_by}
                  </div>
                  <div>
                    <span className="font-medium">Evaluated By:</span> {summary.evaluated_by}
                  </div>
                  <div>
                    <span className="font-medium">Class:</span> {summary.class_name}
                  </div>
                  <div>
                    <span className="font-medium">Section:</span> {summary.section_name}
                  </div>
                  <div>
                    <span className="font-medium">Subject Group:</span> {summary.subject_group_name}
                  </div>
                  <div>
                    <span className="font-medium">Subject:</span> {summary.subject_name}
                  </div>
                  <div>
                    <span className="font-medium">Total Marks:</span> {summary.max_marks?.decimal}
                  </div>
                  <div>
                    <span className="font-medium">Description:</span>
                    <br />
                    <div dangerouslySetInnerHTML={{ __html: summary.description || "-" }} />
                  </div>
                </>
              ) : (
                <div>No summary data found.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvaluateHomeworkModal;
