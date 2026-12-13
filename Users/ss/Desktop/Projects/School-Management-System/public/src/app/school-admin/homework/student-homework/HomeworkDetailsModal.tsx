import React, { useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { trytonApiCall } from "@/lib/utils";

interface HomeworkDetailsModalProps {
  open: boolean;
  onClose: () => void;
  homework: any;
}

interface FileWithPreview {
  file: File;
  preview: string;
  id: string;
}

// Fetch homework submission for current student
const fetchHomeworkSubmission = async (homeworkId: number, studentId: number) => {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.submission.search_read",
    id: 1,
    params: [
      [
        ["homework", "=", homeworkId],
        ["student", "=", studentId]
      ],
      0,
      1,
      null,
      [
        "id",
        "homework",
        "student",
        "status",
        "submission_date",
        "marks_obtained",
        "evaluation_date",
        "evaluated_by",
        "remarks",
        "submitted_file_url",
        "submitted_filename"
      ],
      {}
    ]
  };

  const data = await trytonApiCall(body);
  
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch homework submission");
  }

  return data[0] || null; // Return the first submission or null if none found
};


const fetchHomeworkDetails = async (homeworkId: number) => {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.read",
    id: 1,
    params: [
      [homeworkId],
      [
        "id",
        "class_",
        "class_.name",
        "section",
        "section.name",
        "subject_group",
        "subject_group.name",
        "subject",
        "subject.name",
        "subject.code",
        "homework_date",
        "submission_date",
        "evaluation_date",
        "max_marks",
        "description",
        "attachment_url",
        "attachment_filename",
        "created_by",
        "created_by.name",
        "active"
      ],
      {}
    ]
  };

  const data = await trytonApiCall(body);
  
  if (data?.error) {
    throw new Error(data.error.message || "Failed to fetch homework details");
  }

  return data[0]; // Return the first (and only) homework record
};

// Convert file to base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

// Homework submission API with file support
const submitHomeworkWithMessage = async (homeworkId: number, studentId: number, message: string, files: FileWithPreview[] = []) => {
  // Prepare params array based on whether files exist
  let params;
  if (files.length > 0) {
    // If files exist, include file data
    const fileWithPreview = files[0]; // Take first file for now
    const base64Data = await fileToBase64(fileWithPreview.file);
    
    params = [
      homeworkId,
      studentId,
      message,
      base64Data,
      fileWithPreview.file.name,
      {}
    ];
  } else {
    // If no files, just include empty object
    params = [
      homeworkId,
      studentId,
      message,
      {}
    ];
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.homework.submission.create_submission_with_message",
    id: 406,
    params: params
  };

  const data = await trytonApiCall(body);
  
  if (data?.error) {
    throw new Error(data.error.message || "Failed to submit homework");
  }

  return data;
};

function stripHtml(html: string) {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

const HomeworkDetailsModal: React.FC<HomeworkDetailsModalProps> = ({ open, onClose, homework }) => {
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [homeworkDetails, setHomeworkDetails] = useState<any>(null);
  const [homeworkSubmission, setHomeworkSubmission] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Fetch homework details and submission when modal opens
  useEffect(() => {
    if (open && homework?.id) {
      setLoadingDetails(true);
      const studentId = localStorage.getItem("studentId") || 135; // Static student ID for testing
      
      // Fetch both homework details and submission data
      Promise.all([
        fetchHomeworkDetails(homework.id),
        fetchHomeworkSubmission(homework.id, Number(studentId))
      ])
        .then(([details, submission]) => {
          setHomeworkDetails(details);
          setHomeworkSubmission(submission);
          
          // Pre-fill message if submission exists
          if (submission?.remarks) {
            setMessage(submission.remarks);
          }
        })
        .catch((error) => {
          console.error("Error fetching homework data:", error);
          toast.custom((t) => (
            <Toast type="error" message="Failed to fetch homework data" onClose={() => toast.dismiss(t.id)} />
          ));
        })
        .finally(() => {
          setLoadingDetails(false);
        });
    }
  }, [open, homework?.id]);

  if (!open || !homework) return null;

  // Helper function to format date
  const formatDate = (dateObj: any): string => {
    if (typeof dateObj === "string") return dateObj;
    if (dateObj && typeof dateObj === "object" && "year" in dateObj) {
      const { year, month, day } = dateObj;
      return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
    }
    return "";
  };

  // Helper function to format decimal
  const formatDecimal = (decimalObj: any): string => {
    if (typeof decimalObj === "number") return decimalObj.toString();
    if (decimalObj && typeof decimalObj === "object" && "decimal" in decimalObj) {
      return decimalObj.decimal;
    }
    return "";
  };

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.custom((t) => (
          <Toast type="error" message={`File ${file.name} is too large. Maximum size is 10MB.`} onClose={() => toast.dismiss(t.id)} />
        ));
        setSelectedFile(null);
        return;
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
        'image/gif',
        'text/plain'
      ];

      if (!allowedTypes.includes(file.type)) {
        toast.custom((t) => (
          <Toast type="error" message={`File ${file.name} is not a supported format.`} onClose={() => toast.dismiss(t.id)} />
        ));
        setSelectedFile(null);
        return;
      }

      setSelectedFile(file);
    } else {
      setSelectedFile(null);
    }
  };

  // Remove file
  const removeFile = () => {
    setSelectedFile(null);
  };

  // Handle save
  const handleSave = async () => {
    if (!message.trim()) {
      toast.custom((t) => (
        <Toast type="error" message="Please enter a message" onClose={() => toast.dismiss(t.id)} />
      ));
      return;
    }

    setUploading(true);
    try {
      // Get student ID from localStorage or use static value for testing
      const studentId = localStorage.getItem("studentId") || 99; // Static student ID for testing
      
      // Submit homework with message and file
      const files = selectedFile ? [{ file: selectedFile, preview: '', id: '1' }] : [];
      await submitHomeworkWithMessage(homework.id, Number(studentId), message, files);
      
      toast.custom((t) => (
        <Toast type="success" message="Homework submitted successfully!" onClose={() => toast.dismiss(t.id)} />
      ));
      
      setMessage("");
      setSelectedFile(null);
      onClose();
    } catch (error) {
      console.error("Error submitting homework:", error);
      toast.custom((t) => (
        <Toast type="error" message="Failed to submit homework. Please try again." onClose={() => toast.dismiss(t.id)} />
      ));
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end bg-black/50">
      <div
        className="bg-white rounded-lg shadow-lg overflow-hidden flex"
        style={{
          width: "70vw",
          height: "70vh",
          position: "absolute",
          top: "80px", // adjust as per header height
          left: "260px", // adjust as per sidebar width
          maxWidth: "none"
        }}
      >
        {/* Left: Details Form */}
        <div className="flex-1 pr-8 pl-8 pt-8 border-r border-gray-200">
          <h2 className="text-2xl font-semibold mb-6">Homework Details</h2>
          <div className="mb-6">
            <label className="block font-semibold mb-1">Description</label>
            {loadingDetails ? (
              <div className="text-gray-500 mb-4">Loading homework details...</div>
            ) : (
              <div className="text-gray-700 mb-4">
                {homeworkDetails?.description ? stripHtml(homeworkDetails.description) : (homework.description ? stripHtml(homework.description) : "-")}
              </div>
            )}
            
            {/* Show submitted files if they exist */}
            {homeworkSubmission?.submitted_filename && (
              <div className="mb-4">
                <label className="block font-semibold mb-2">Submitted Document:</label>
                <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-green-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  {homeworkSubmission.submitted_file_url ? (
                    <a
                      href={homeworkSubmission.submitted_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-600 underline hover:text-green-800"
                    >
                      {homeworkSubmission.submitted_filename}
                    </a>
                  ) : (
                    <span className="text-green-700">{homeworkSubmission.submitted_filename}</span>
                  )}
                  <span className="text-xs text-green-600 ml-auto">
                    Submitted on {homeworkSubmission.submission_date ? formatDate(homeworkSubmission.submission_date) : 'Unknown date'}
                  </span>
                </div>
              </div>
            )}
            
            <hr className="mb-4 border-gray-300" />
            <label className="block font-semibold mb-1">
              Message <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded px-3 py-2 mb-4"
              placeholder="Enter your message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <label className="block font-semibold mb-1">Attach Document</label>
            <input
              type="file"
              className="w-full border border-gray-300 rounded px-3 py-2 mb-4"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.txt"
              disabled={uploading}
            />
            {selectedFile && (
              <div className="flex items-center mb-4">
                <span className="text-sm text-gray-700 truncate">{selectedFile.name}</span>
                <button
                  type="button"
                  onClick={removeFile}
                  className="text-red-500 hover:text-red-700 ml-2"
                >
                  ×
                </button>
              </div>
            )}
            <button 
              className={`px-6 py-2 rounded font-medium transition-colors ${
                uploading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-[#4E99AD] hover:bg-[#4E99AD]/80'
              } text-white`}
              onClick={handleSave}
              disabled={uploading}
            >
              {uploading ? 'Submitting...' : 'Submit Homework'}
            </button>
          </div>
        </div>
        {/* Right: Summary */}
        <div className="w-96 pl-8 pt-8 pr-8">
          <h3 className="text-xl font-semibold mb-4">Summary</h3>
          {loadingDetails ? (
            <div className="text-gray-500">Loading homework details...</div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span role="img" aria-label="calendar">
                  📅
                </span>{" "}
                <b>Homework Date:</b> {homeworkDetails?.homework_date ? formatDate(homeworkDetails.homework_date) : (homework.homeworkDate || "-")}
              </div>
              <div className="flex items-center gap-2">
                <span role="img" aria-label="calendar">
                  📅
                </span>{" "}
                <b>Submission Date:</b> {homeworkDetails?.submission_date ? formatDate(homeworkDetails.submission_date) : (homework.submissionDate || "-")}
              </div>
              <div className="flex items-center gap-2">
                <span role="img" aria-label="calendar">
                  📅
                </span>{" "}
                <b>Evaluation Date:</b> {homeworkDetails?.evaluation_date ? formatDate(homeworkDetails?.evaluation_date) : "-"}
              </div>
              <div>
                <b>Created By:</b> {homeworkDetails?.["created_by."]?.name || homework.createdBy || "-"}
              </div>
              <div>
                <b>Evaluated By:</b> {homeworkSubmission?.evaluated_by || "-"}
              </div>
              {homeworkSubmission?.marks_obtained && (
                <div>
                  <b>Marks Obtained:</b> {formatDecimal(homeworkSubmission.marks_obtained)}
                </div>
              )}
              {homeworkSubmission?.submission_date && (
                <div>
                  <b>Submission Date:</b> {formatDate(homeworkSubmission.submission_date)}
                </div>
              )}
              {homeworkSubmission?.evaluation_date && (
                <div>
                  <b>Evaluation Date:</b> {homeworkDetails?.evaluation_date ? formatDate(homeworkDetails?.evaluation_date) : "-"}
                </div>
              )}
              <div>
                <b>Class:</b> {homeworkDetails?.["class_."]?.name || homework.class || "-"}
              </div>
              <div>
                <b>Section:</b> {homeworkDetails?.["section."]?.name || homework.section || "-"}
              </div>
              <div>
                <b>Subject:</b> {homeworkDetails?.["subject."]?.name || homework.subject || "-"}
              </div>
              <div>
                <b>Subject Code:</b> {homeworkDetails?.["subject."]?.code || "-"}
              </div>
              <div>
                <b>Subject Group:</b> {homeworkDetails?.["subject_group."]?.name || "-"}
              </div>
              <div>
                <b>Max Marks:</b> {homeworkDetails?.max_marks ? formatDecimal(homeworkDetails.max_marks) : ("-")}
              </div>
              <div>
                <b>Status:</b>{" "}
                <span className={`px-2 py-1 rounded text-xs font-semibold ${
                  homework.status === 'Pending' ? 'bg-yellow-500 text-white' :
                  homework.status === 'Completed' ? 'bg-[#4E99AD] text-white' :
                  homework.status === 'Submitted' ? 'bg-green-500 text-white' :
                  homework.status === 'Evaluated' ? 'bg-purple-500 text-white' :
                  'bg-gray-500 text-white' // Closed
                }`}>
                  {homework.status || 'Pending'}
                </span>
              </div>
              {homeworkDetails?.attachment_filename && (
                <div>
                  <b>Attachment:</b>{" "}
                  {homeworkDetails.attachment_url ? (
                    <a
                      href={homeworkDetails.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4E99AD] underline"
                    >
                      {homeworkDetails.attachment_filename}
                    </a>
                  ) : (
                    <span>{homeworkDetails.attachment_filename}</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-2xl text-gray-400 hover:text-gray-600 font-bold"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default HomeworkDetailsModal;
