import React from 'react';
import { CreditCard } from "lucide-react";
import { formatAmount, getClassSection, getFeeType } from '@/lib/utils/fees-utils';

interface PaySelectedModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFees: number[];
  fees: any[];
  student: any;
  classMap: Record<number, string>;
  sectionMap: Record<number, string>;
  feeTypeMap: Record<number, string>;
  onConfirm: () => void;
}

export const PaySelectedModal: React.FC<PaySelectedModalProps> = ({
  isOpen,
  onClose,
  selectedFees,
  fees,
  student,
  classMap,
  sectionMap,
  feeTypeMap,
  onConfirm
}) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 backdrop-blur-sm bg-opacity-300 flex items-center justify-center z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg w-full max-w-sm sm:max-w-lg mx-4 transform transition-all duration-300 ease-in-out hover:shadow-xl">
        <div className="flex justify-between items-center mb-4 border-b-2 border-gray-300 pb-2">
          <h2 className="text-xl font-semibold text-gray-800">Pay Fees</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>
        
        <div className="space-y-4">
          {/* Selected Fees List */}
          {selectedFees.map(feeId => {
            const fee = fees.find(f => f.id === feeId);
            if (!fee) return null;
            
            const totalAmount = Number(fee.amount?.decimal) + (Number(fee.fine?.decimal) || 0);
            
            return (
              <div key={feeId} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-800">
                    {getClassSection(student, classMap, sectionMap)} ({getFeeType(fee.fees_type, feeTypeMap)})
                  </div>
                  <div className="text-sm text-gray-600">{getFeeType(fee.fees_type, feeTypeMap)}</div>
                  {fee.fine && Number(fee.fine.decimal) > 0 && (
                    <div className="text-sm text-red-600">Fine: {formatAmount(fee.fine)}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">{formatAmount(totalAmount)}</div>
                </div>
              </div>
            );
          })}
          
          {/* Total Amount */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total Pay:</span>
              <span className="text-green-600">
                {formatAmount(
                  selectedFees.reduce((total, feeId) => {
                    const fee = fees.find(f => f.id === feeId);
                    if (!fee) return total;
                    return total + Number(fee.amount?.decimal) + (Number(fee.fine?.decimal) || 0);
                  }, 0)
                )}
              </span>
            </div>
          </div>
          
          <div className="flex justify-end mt-6">
            <button
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded transition duration-200 flex items-center gap-2"
              onClick={onConfirm}
            >
              <CreditCard className="w-4 h-4" />
              Pay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
