"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchOfflineBankPayments } from "@/lib/api/expense";
import { submitOfflinePayment, submitBulkPayments, fetchProcessingFees } from "@/lib/api/fees-payment";
import PageHeader from "@/components/ui/PageHeader";
import Image from "next/image";
import { Printer, CreditCard, Download } from "lucide-react";
import { fileToBase64 } from "@/lib/utils";
import { useAuth } from "@/lib/context/AuthContext";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { PaySelectedModal } from "@/components/ui/PaySelectedModal";
import { OfflinePaymentModal } from "@/components/ui/OfflinePaymentModal";
import { OfflineBankPaymentsModal } from "@/components/ui/OfflineBankPaymentsModal";
import { ProcessingFeesModal } from "@/components/ui/ProcessingFeesModal";
import { FeesTable } from "@/components/ui/FeesTable";
import {
  formatAmount,
  getFeeType,
  getClassSection,
  normalizeStatus,
  getStudentPhotoSrc,
  formatDate
} from "@/lib/utils/fees-utils";
import { generateFeesReceipt } from "@/lib/utils/print-utils";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useStudentSelection } from "@/shared/hooks/useStudentSelection";
import { useMappings } from "@/shared/hooks/useMappings";
import { useStudentInfo } from "@/shared/hooks/useStudentInfo";
import { useStudentFees } from "@/shared/hooks/useStudentFees";

export default function StudentFeesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const currencyCode = useCurrencyStore((s) => s.currencyCode) || "USD";
  const { studentId } = useStudentSelection(user);
  const { classMap, sectionMap, feeTypeMap } = useMappings();
  const { student, loading } = useStudentInfo(studentId);
  const { fees, refreshFees, setFees } = useStudentFees(studentId);
  const [showOfflinePaymentModal, setShowOfflinePaymentModal] = useState(false);
  const [selectedFeeForPayment, setSelectedFeeForPayment] = useState<any>(null);
  const [offlinePaymentData, setOfflinePaymentData] = useState({
    payment_date: new Date().toISOString().split("T")[0],
    payment_from: "",
    paid_amount: 0,
    mode: "cash",
    reference: "",
    proof_of_payment: null as File | null
  });

  // New state variables for additional functionalities
  const [selectedFees, setSelectedFees] = useState<number[]>([]);
  const [showPaySelectedModal, setShowPaySelectedModal] = useState(false);
  const [showOfflinePaymentsModal, setShowOfflinePaymentsModal] = useState(false);
  const [showProcessingFeesModal, setShowProcessingFeesModal] = useState(false);
  const [offlinePayments, setOfflinePayments] = useState<any[]>([]);
  const [processingFees, setProcessingFees] = useState<any[]>([]);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<any>(null);

  // data fetching moved to hooks above

  const handlePrintReceipt = async (feeId: number) => {
    await generateFeesReceipt([feeId], fees, student, classMap, sectionMap, feeTypeMap);
  };

  const handleOfflinePayment = (fee: any) => {
    setSelectedFeeForPayment(fee);
    setOfflinePaymentData({
      payment_date: new Date().toISOString().split("T")[0],
      payment_from: "",
      paid_amount: Number(fee.amount?.decimal) || 0,
      mode: "cash",
      reference: "",
      proof_of_payment: null
    });
    setShowOfflinePaymentModal(true);
  };

  const handleConfirmPayment = () => {
    setConfirmAction({
      type: "payment",
      title: "Confirm Payment Submission",
      message: `Are you sure you want to submit this offline payment for ${getFeeType(selectedFeeForPayment?.fees_type, feeTypeMap)}?`,
      confirmLabel: "Yes, submit payment"
    });
    setConfirmModalOpen(true);
  };

  const handleConfirmBulkPayment = () => {
    setConfirmAction({
      type: "bulk_payment",
      title: "Confirm Bulk Payment Submission",
      message: `Are you sure you want to submit offline payments for ${selectedFees.length} selected fees?`,
      confirmLabel: "Yes, submit payments"
    });
    setConfirmModalOpen(true);
  };

  const handleBulkPaymentSubmit = async () => {
    if (!studentId || selectedFees.length === 0) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Missing required data"
          subText="Please ensure fees are selected"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    try {
      // Create payment data for each selected fee with default values
      const paymentRecords = selectedFees.map((feeId) => {
        const fee = fees.find((f) => f.id === feeId);
        const paymentData: any = {
          student: studentId,
          payment_date: new Date().toISOString().split("T")[0], // Today's date
          payment_from: "Student Portal", // Default payment source
          mode: "online", // Default payment mode
          paid_amount: fee ? Number(fee.amount?.decimal) || 0 : 0,
          fees: [["add", [feeId]]],
          class_: student.class_,
          fee_type: fee?.fees_type,
          comment: "Bulk payment submission from student portal"
        };

        return paymentData;
      });

      const payload = {
        jsonrpc: "2.0",
        method: "model.school.student.fees.payment.create",
        id: 1,
        params: [paymentRecords, {}]
      };

      const response = await submitBulkPayments(paymentRecords);

      // Check if the response indicates success
      const isSuccess =
        response && (Array.isArray(response) || response.result || (typeof response === "object" && !response.error));

      if (isSuccess) {
        // Show success toast
        toast.custom((t) => (
          <Toast
            type="success"
            message="Bulk payments submitted successfully!"
            subText={`${selectedFees.length} payments processed`}
            onClose={() => toast.dismiss(t.id)}
          />
        ));

        // Close the modal
        setShowPaySelectedModal(false);

        // Clear selected fees
        setSelectedFees([]);

        // Refresh the fees data
        await refreshFees();
      } else {
        throw new Error(`Failed to submit bulk payments: ${response?.error?.message || "Unknown error"}`);
      }
    } catch (error: any) {
      // Handle error

      // Show error toast
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to submit bulk payments"
          subText={error?.message || "Unknown error occurred"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const handleOfflinePaymentSubmit = async () => {
    if (!selectedFeeForPayment || !studentId) {
      toast.custom((t) => (
        <Toast
          type="error"
          message="Missing required data"
          subText="Please ensure all required fields are filled"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    try {
      // Convert file to base64 if attachment exists
      let attachmentBase64 = "";
      let attachmentFilename = "";

      if (offlinePaymentData.proof_of_payment) {
        try {
          attachmentBase64 = await fileToBase64(offlinePaymentData.proof_of_payment);
          attachmentFilename = offlinePaymentData.proof_of_payment.name;
        } catch (error) {
          // Error converting file to base64
          toast.custom((t) => (
            <Toast
              type="error"
              message="File processing error"
              subText="Error processing the uploaded file. Please try again."
              onClose={() => toast.dismiss(t.id)}
            />
          ));
          return;
        }
      }

      // Build the payment data object
      const paymentData: any = {
        student: studentId,
        payment_date: offlinePaymentData.payment_date,
        payment_from: offlinePaymentData.payment_from,
        mode: offlinePaymentData.mode,
        paid_amount: offlinePaymentData.paid_amount,
        fees: [["add", [selectedFeeForPayment.id]]],
        class_: student.class_,
        fee_type: selectedFeeForPayment.fees_type,
        comment: offlinePaymentData.reference || "Offline payment submission"
      };

      // Only add attachment fields if a file was uploaded
      if (attachmentBase64 && attachmentFilename) {
        paymentData.attachment_upload = attachmentBase64;
        paymentData.attachment_filename = attachmentFilename;
      }

      const payload = {
        jsonrpc: "2.0",
        method: "model.school.student.fees.payment.create",
        id: 1,
        params: [[paymentData], {}]
      };

      const response = await submitOfflinePayment(paymentData);

      // Check if the response indicates success
      // The trytonApiCall returns data?.result ?? data, so we need to check both cases
      const isSuccess =
        response &&
        // Case 1: response is the result directly (array with payment ID)
        (Array.isArray(response) ||
          // Case 2: response has a result field
          response.result ||
          // Case 3: response is an object without error
          (typeof response === "object" && !response.error));

      if (isSuccess) {
        // Show success toast
        toast.custom((t) => (
          <Toast
            type="success"
            message="Payment submitted successfully!"
            subText={`${getFeeType(selectedFeeForPayment.fees_type, feeTypeMap)} - ${currencySymbol}${offlinePaymentData.paid_amount}`}
            onClose={() => toast.dismiss(t.id)}
          />
        ));

        // Close the payment modal
        setShowOfflinePaymentModal(false);
        setSelectedFeeForPayment(null);

        // Reset form data
        setOfflinePaymentData({
          payment_date: new Date().toISOString().split("T")[0],
          payment_from: "",
          paid_amount: 0,
          mode: "cash",
          reference: "",
          proof_of_payment: null
        });

        // Refresh the fees data
        await refreshFees();
      } else {
        throw new Error(`Failed to submit payment: ${response?.error?.message || "Unknown error"}`);
      }
    } catch (error: any) {
      // Handle error

      // Show error toast
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to submit payment"
          subText={error?.message || "Unknown error occurred"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/jpg",
        "image/webp",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ];

      if (!allowedTypes.includes(file.type)) {
        toast.custom((t) => (
          <Toast
            type="error"
            message="Invalid file type"
            subText={`File type '${file.type}' is not allowed. Please upload PDF, image, or document files only.`}
            onClose={() => toast.dismiss(t.id)}
          />
        ));
        // Reset the file input
        event.target.value = "";
        return;
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        toast.custom((t) => (
          <Toast
            type="error"
            message="File too large"
            subText="Please upload a file smaller than 10MB."
            onClose={() => toast.dismiss(t.id)}
          />
        ));
        event.target.value = "";
        return;
      }

      setOfflinePaymentData({ ...offlinePaymentData, proof_of_payment: file });
    }
  };

  const handleRemoveFile = () => {
    setOfflinePaymentData({ ...offlinePaymentData, proof_of_payment: null });
    // Reset the file input
    const fileInput = document.getElementById("file-upload") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const handleDownloadFeesReport = () => {
    // This would generate and download a fees report
    toast.custom((t) => (
      <Toast
        type="info"
        message="Feature coming soon"
        subText="Fees report download functionality will be implemented"
        onClose={() => toast.dismiss(t.id)}
      />
    ));
  };

  // Handler for Pay Selected button
  const handlePaySelected = () => {
    if (selectedFees.length === 0) {
      toast.custom((t) => (
        <Toast
          type="warning"
          message="No fees selected"
          subText="Please select at least one fee to pay"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }
    setShowPaySelectedModal(true);
  };

  // Handler for Print Selected button
  const handlePrintSelected = async () => {
    if (selectedFees.length === 0) {
      toast.custom((t) => (
        <Toast
          type="warning"
          message="No fees selected"
          subText="Please select at least one fee to print"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      return;
    }

    // Generate and print a comprehensive receipt for selected fees
    await generateFeesReceipt(selectedFees, fees, student, classMap, sectionMap, feeTypeMap);
  };

  // Handler for Processing Fees button
  const handleProcessingFees = async () => {
    try {
      // Fetch fees with processing status
      const response = await fetchProcessingFees(studentId!);

      const arr = Array.isArray(response) ? response : response?.result || [];
      setProcessingFees(arr);
      setShowProcessingFeesModal(true);
    } catch (error) {
      // Handle error
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to fetch processing fees"
          subText="Please try again later"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  // Handler for Offline Bank Payments button
  const handleOfflineBankPayments = async () => {
    try {
      const payments = await fetchOfflineBankPayments([["student", "=", studentId]] as any);
      setOfflinePayments(payments);
      setShowOfflinePaymentsModal(true);
    } catch (error) {
      // Handle error
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to fetch offline payments"
          subText="Please try again later"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    }
  };

  if (!studentId) {
    return (
      <div className="p-6">
        <PageHeader title="My Fees" />
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-red-600">Student ID not found. Please contact administrator.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
        <PageHeader title="Student Fees" />
        <button
          className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-2 rounded flex items-center justify-center sm:justify-start text-sm sm:text-base"
          onClick={() => router.back()}
        >
          <span className="mr-2">&larr;</span> Back
        </button>
      </div>

      {loading ? (
        <div>Loading...</div>
      ) : student ? (
        <div className="bg-white rounded-lg shadow p-3 sm:p-4 lg:p-6 mb-4 sm:mb-6">
          <div className="flex flex-col md:flex-row gap-4 sm:gap-6 mb-4">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded overflow-hidden bg-gray-100 flex items-center justify-center mx-auto md:mx-0">
              <Image
                src={getStudentPhotoSrc(student)}
                alt="Student"
                width={128}
                height={128}
                className="object-cover w-full h-full"
                unoptimized={student?.student_photo_url ? true : false}
              />
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-2 text-xs sm:text-sm">
              <div>
                <b>Name</b>
                <br />
                {student.first_name} {student.last_name}
              </div>
              <div>
                <b>Class (Section)</b>
                <br />
                {getClassSection(student, classMap, sectionMap)}
              </div>
              <div>
                <b>Father Name</b>
                <br />
                {student.father_name || student.parents_name || "-"}
              </div>
              <div>
                <b>Admission No</b>
                <br />
                {student.admission_no || "-"}
              </div>
              <div>
                <b>Mobile Number</b>
                <br />
                {student.mobile_number || "-"}
              </div>
              <div>
                <b>Roll Number</b>
                <br />
                {student.roll_number || "-"}
              </div>
              <div>
                <b>Category</b>
                <br />
                {student.category || "-"}
              </div>
              <div>
                <b>RTE</b>
                <br />
                <span className={student.rte ? "text-green-600" : "text-red-600"}>{student.rte ? "Yes" : "No"}</span>
              </div>
            </div>
          </div>

          {/* Major Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-4">
            <button
              className="bg-[#4E99AD] text-white px-3 py-2 rounded flex items-center justify-center gap-2 hover:bg-[#4E99AD]/90 text-sm sm:text-base"
              onClick={handlePrintSelected}
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print Selected</span>
              <span className="sm:hidden">Print</span>
            </button>
            <button
              className="bg-[#4E99AD] text-white px-3 py-2 rounded cursor-pointer flex items-center justify-center gap-2 hover:bg-[#4E99AD]/90 text-sm sm:text-base"
              onClick={handlePaySelected}
            >
              <CreditCard className="w-4 h-4" />
              <span className="hidden sm:inline">Pay Selected</span>
              <span className="sm:hidden">Pay</span>
            </button>
            <button
              className="bg-[#4E99AD] text-white px-3 py-2 rounded cursor-pointer flex items-center justify-center gap-2 hover:bg-[#4E99AD]/90 text-sm sm:text-base"
              onClick={handleProcessingFees}
            >
              <CreditCard className="w-4 h-4" />
              <span className="hidden sm:inline">Processing Fees</span>
              <span className="sm:hidden">Processing</span>
            </button>
            <button
              className="bg-[#4E99AD] text-white px-3 py-2 rounded cursor-pointer flex items-center justify-center gap-2 hover:bg-[#4E99AD]/90 text-sm sm:text-base"
              onClick={handleOfflineBankPayments}
            >
              <CreditCard className="w-4 h-4" />
              <span className="hidden sm:inline">Offline Bank Payments</span>
              <span className="sm:hidden">Offline</span>
            </button>
          </div>

          <FeesTable
            fees={fees}
            feeTypeMap={feeTypeMap}
            selectedFees={selectedFees}
            onFeeSelect={(feeId) => {
              setSelectedFees(
                selectedFees.includes(feeId) ? selectedFees.filter((id) => id !== feeId) : [...selectedFees, feeId]
              );
            }}
            onSelectAll={() => {
              setSelectedFees(selectedFees.length === fees.length ? [] : fees.map((f) => f.id));
            }}
            onPrintReceipt={handlePrintReceipt}
            onOfflinePayment={handleOfflinePayment}
          />
        </div>
      ) : (
        <div>No student found.</div>
      )}

      <PaySelectedModal
        isOpen={showPaySelectedModal}
        onClose={() => setShowPaySelectedModal(false)}
        selectedFees={selectedFees}
        fees={fees}
        student={student}
        classMap={classMap}
        sectionMap={sectionMap}
        feeTypeMap={feeTypeMap}
        onConfirm={handleConfirmBulkPayment}
      />

      <OfflinePaymentModal
        isOpen={showOfflinePaymentModal}
        onClose={() => {
          setShowOfflinePaymentModal(false);
          setSelectedFeeForPayment(null);
        }}
        selectedFeeForPayment={selectedFeeForPayment}
        offlinePaymentData={offlinePaymentData}
        feeTypeMap={feeTypeMap}
        onDataChange={setOfflinePaymentData}
        onFileUpload={handleFileUpload}
        onRemoveFile={handleRemoveFile}
        onSubmit={handleConfirmPayment}
      />

      <OfflineBankPaymentsModal
        isOpen={showOfflinePaymentsModal}
        onClose={() => setShowOfflinePaymentsModal(false)}
        offlinePayments={offlinePayments}
      />

      <ProcessingFeesModal
        isOpen={showProcessingFeesModal}
        onClose={() => setShowProcessingFeesModal(false)}
        processingFees={processingFees}
        feeTypeMap={feeTypeMap}
      />

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setConfirmAction(null);
        }}
        onConfirm={() => {
          if (confirmAction?.type === "payment") {
            handleOfflinePaymentSubmit();
          } else if (confirmAction?.type === "bulk_payment") {
            handleBulkPaymentSubmit();
          }
          setConfirmModalOpen(false);
          setConfirmAction(null);
        }}
        title={confirmAction?.title || "Confirm Action"}
        message={confirmAction?.message || "Are you sure you want to proceed?"}
        confirmLabel={confirmAction?.confirmLabel || "Yes, proceed"}
        cancelLabel="Cancel"
        type={confirmAction?.type === "payment" || confirmAction?.type === "bulk_payment" ? "save" : "delete"}
      />
    </div>
  );
}
