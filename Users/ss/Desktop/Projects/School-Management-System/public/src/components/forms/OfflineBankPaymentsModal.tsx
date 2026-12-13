import React from 'react';
import { formatAmount, formatDate } from '@/lib/utils/fees-utils';

interface OfflineBankPaymentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  offlinePayments: any[];
}

export const OfflineBankPaymentsModal: React.FC<OfflineBankPaymentsModalProps> = ({
  isOpen,
  onClose,
  offlinePayments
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
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg w-full max-w-sm sm:max-w-lg mx-4 max-h-[80vh] overflow-y-auto transform transition-all duration-300 ease-in-out hover:shadow-xl">
        <div className="flex justify-between items-center mb-4 border-b-2 border-gray-300 pb-2">
          <h2 className="text-xl font-semibold text-gray-800">Offline Bank Payments</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead>
              <tr>
                <th className="px-2 py-2 text-left font-medium text-gray-500">Payment ID</th>
                <th className="px-2 py-2 text-left font-medium text-gray-500">Payment Date</th>
                <th className="px-2 py-2 text-left font-medium text-gray-500">Mode</th>
                <th className="px-2 py-2 text-left font-medium text-gray-500">Amount</th>
                <th className="px-2 py-2 text-left font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {offlinePayments.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">No offline payments found</td></tr>
              ) : (
                offlinePayments.map((payment, idx) => (
                  <tr key={payment.id || idx}>
                    <td className="px-2 py-2">{payment.payment_id || '-'}</td>
                    <td className="px-2 py-2">{formatDate(payment.payment_date)}</td>
                    <td className="px-2 py-2">{payment.mode || '-'}</td>
                    <td className="px-2 py-2">{formatAmount(payment.paid_amount)}</td>
                    <td className="px-2 py-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        payment.status === 'approved' ? 'bg-green-100 text-green-700' : 
                        payment.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                        'bg-red-100 text-red-700'
                      }`}>
                        {payment.status || 'pending'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
