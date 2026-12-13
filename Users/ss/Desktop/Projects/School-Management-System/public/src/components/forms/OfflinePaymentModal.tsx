import React from 'react';
import { formatAmount, getFeeType } from '@/lib/utils/fees-utils';
import { useCurrencyStore } from "@/lib/store/currencyStore";

interface OfflinePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFeeForPayment: any;
  offlinePaymentData: {
    payment_date: string;
    payment_from: string;
    paid_amount: number;
    mode: string;
    reference: string;
    proof_of_payment: File | null;
  };
  feeTypeMap: Record<number, string>;
  onDataChange: (data: any) => void;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: () => void;
  onSubmit: () => void;
}

export const OfflinePaymentModal: React.FC<OfflinePaymentModalProps> = ({
  isOpen,
  onClose,
  selectedFeeForPayment,
  offlinePaymentData,
  feeTypeMap,
  onDataChange,
  onFileUpload,
  onRemoveFile,
  onSubmit
}) => {
  if (!isOpen || !selectedFeeForPayment) return null;
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  return (
    <div 
      className="fixed inset-0 backdrop-blur-sm bg-opacity-300 flex items-center justify-center z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg w-full max-w-sm sm:max-w-2xl mx-4 max-h-[90vh] overflow-y-auto transform transition-all duration-300 ease-in-out hover:shadow-xl">
        <div className="flex justify-between items-center mb-4 border-b-2 border-gray-300 pb-2">
          <h2 className="text-xl font-semibold text-gray-800">Offline Bank Payments</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>
        
        <div className="mb-4 p-3 bg-[#4E99AD]/10 rounded-lg">
          <p className="text-sm text-[#4E99AD]">
            <strong>Instructions:</strong> Offline mode of payment are Cash, DD, Online and Cheques.
          </p>
        </div>
        
        <div className="grid grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date Of Payment *</label>
              <input
                type="date"
                value={offlinePaymentData.payment_date}
                onChange={(e) => onDataChange({ ...offlinePaymentData, payment_date: e.target.value })}
                className="w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment From *</label>
              <input
                type="text"
                value={offlinePaymentData.payment_from}
                onChange={(e) => onDataChange({ ...offlinePaymentData, payment_from: e.target.value })}
                className="w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                placeholder="Enter payment source"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount Paid ({currencySymbol}) *</label>
              <input
                type="number"
                value={offlinePaymentData.paid_amount}
                onChange={(e) => onDataChange({ ...offlinePaymentData, paid_amount: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                placeholder="Enter amount"
              />
            </div>
          </div>
          
          {/* Right Column */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode *</label>
              <select
                value={offlinePaymentData.mode}
                onChange={(e) => onDataChange({ ...offlinePaymentData, mode: e.target.value })}
                className="w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              >
                <option value="cash">Cash</option>
                <option value="dd">DD</option>
                <option value="online">Online</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
              <input
                type="text"
                value={offlinePaymentData.reference}
                onChange={(e) => onDataChange({ ...offlinePaymentData, reference: e.target.value })}
                className="w-full border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                placeholder="Transaction ID, Cheque Number, etc."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Proof Of Payment</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                <div className="flex flex-col items-center">
                  <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-sm text-gray-600 mb-2">Drag and drop a file here or click</p>
                  <input
                    type="file"
                    onChange={onFileUpload}
                    className="hidden"
                    id="file-upload"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                  />
                  {offlinePaymentData.proof_of_payment ? (
                    <div className="space-y-2">
                      <p className="text-sm text-green-600 font-medium">
                        ✓ {offlinePaymentData.proof_of_payment.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(offlinePaymentData.proof_of_payment.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <button
                        type="button"
                        onClick={onRemoveFile}
                        className="text-red-600 hover:text-red-800 text-sm underline"
                      >
                        Remove file
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="file-upload"
                      className="bg-[#4E99AD] hover:bg-[#4E99AD]/90 text-white px-4 py-2 rounded cursor-pointer text-sm"
                    >
                      Choose File
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end mt-6">
          <button
            className="bg-[#4E99AD] hover:bg-[#4E99AD]/90 text-white px-6 py-2 rounded transition duration-200"
            onClick={onSubmit}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
