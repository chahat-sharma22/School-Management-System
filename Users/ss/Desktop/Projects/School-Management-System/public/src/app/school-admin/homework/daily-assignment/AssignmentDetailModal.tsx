import React from "react";

interface AssignmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignment: {
    title: string;
    description: string;
    submissionDate: string;
    evaluationDate?: string;
    studentName: string;
    evaluatedBy?: string;
    className: string;
    section: string;
    subject: string;
    attachment_url?: string;
    attachment_filename?: string;
  };
}
export interface TransformedAssignmentData {
  id: number;
  title: string;
  description: string;
  submissionDate: string;
  evaluationDate?: string;
  studentName: string;
  evaluatedBy?: string;
  className: string;
  section: string;
  subject: string;
  attachment_url?: string;
  attachment_filename?: string;
  [key: string]: unknown;
}

const AssignmentDetailModal: React.FC<AssignmentDetailModalProps> = ({ isOpen, onClose, assignment }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-sm bg-black/20">
      <div
        className="bg-white rounded-lg shadow-xl w-[1000px] max-w-[98vw] flex absolute"
        style={{ top: "80px", left: "260px" }}
      >
        <button
          className="absolute top-4 right-6 text-2xl text-gray-500 hover:text-gray-700"
          onClick={onClose}
          aria-label="Close"
        >
          &times;
        </button>
        {/* Left: Assignment Detail */}
        <div className="flex-1 p-8">
          <h2 className="text-xl font-semibold mb-4">Assignment Detail</h2>
          <div className="mb-2">
            <b>Title:</b>
            <span className="inline-block border border-gray-200 rounded px-2 py-1 bg-gray-50 ml-2">
              {assignment.title}
            </span>
          </div>
          <div className="mb-2">
            <b>Description</b>
          </div>
          <div className="border border-gray-200 rounded px-2 py-1 bg-gray-50 mb-2">
            {assignment.description}
          </div>
          <div className="mb-2">
            <b>Uploaded Document:</b>
            {assignment.attachment_url && assignment.attachment_filename ? (
              <a
                href={assignment.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4E99AD] underline hover:text-[#4E99AD] ml-2"
              >
                {assignment.attachment_filename}
              </a>
            ) : (
              <span className="text-gray-400 ml-2">-</span>
            )}
          </div>
        </div>
        {/* Right: Summary */}
        <div className="w-[350px] bg-gray-50 border-l border-gray-200 p-8">
          <h3 className="text-lg font-semibold mb-4">Summary</h3>
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-block">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="#444" strokeWidth="2" />
                <rect x="7" y="9" width="10" height="2" rx="1" fill="#444" />
                <rect x="7" y="13" width="6" height="2" rx="1" fill="#444" />
              </svg>
            </span>
            <b>Submission Date:</b> {assignment.submissionDate}
          </div>
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-block">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2" stroke="#444" strokeWidth="2" />
                <rect x="7" y="9" width="10" height="2" rx="1" fill="#444" />
                <rect x="7" y="13" width="6" height="2" rx="1" fill="#444" />
              </svg>
            </span>
            <b>Evaluation Date:</b> {assignment.evaluationDate || "-"}
          </div>
          <div className="mb-2">
            <b>Student Name:</b> {assignment.studentName}
          </div>
          <div className="mb-2">
            <b>Evaluated By:</b> {assignment.evaluatedBy || "-"}
          </div>
          <div className="mb-2">
            <b>Class:</b> {assignment.className}
          </div>
          <div className="mb-2">
            <b>Section:</b> {assignment.section}
          </div>
          <div className="mb-2">
            <b>Subject:</b> {assignment.subject}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignmentDetailModal;
