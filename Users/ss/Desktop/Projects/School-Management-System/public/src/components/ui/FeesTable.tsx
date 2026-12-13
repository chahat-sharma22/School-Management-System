import React from 'react';
import { Printer, CreditCard } from "lucide-react";
import { formatAmount, getFeeType, normalizeStatus, formatDate } from '@/lib/utils/fees-utils';

interface FeesTableProps {
  fees: any[];
  feeTypeMap: Record<number, string>;
  selectedFees: number[];
  onFeeSelect: (feeId: number) => void;
  onSelectAll: () => void;
  onPrintReceipt: (feeId: number) => void;
  onOfflinePayment: (fee: any) => void;
}

export const FeesTable: React.FC<FeesTableProps> = ({
  fees,
  feeTypeMap,
  selectedFees,
  onFeeSelect,
  onSelectAll,
  onPrintReceipt,
  onOfflinePayment
}) => {
  const allSelected = fees.length > 0 && selectedFees.length === fees.length;

  return (
    <div className="overflow-x-auto -mx-3 sm:mx-0">
      <div className="min-w-full inline-block align-middle">
        <table className="min-w-full divide-y divide-gray-200 text-xs sm:text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">
                <input 
                  type="checkbox" 
                  checked={allSelected}
                  onChange={onSelectAll}
                  className="rounded"
                />
              </th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">Fees</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden sm:table-cell">Due Date</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">Status</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">Amount</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden lg:table-cell">Payment ID</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden md:table-cell">Mode</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden lg:table-cell">Date</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden xl:table-cell">Discount</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden xl:table-cell">Fine</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm hidden md:table-cell">Paid</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">Balance</th>
              <th className="px-2 py-3 text-left font-medium text-gray-500 text-xs sm:text-sm">Action</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fees.map((fee, idx) => {
              const isSelected = selectedFees.includes(fee.id);
              
              return (
                <tr key={fee.id || idx} className={normalizeStatus(fee.status) === 'Unpaid' ? 'bg-red-50' : ''}>
                  <td className="px-2 py-3">
                    <input 
                      type="checkbox" 
                      checked={isSelected}
                      onChange={() => onFeeSelect(fee.id)}
                      className="rounded"
                    />
                  </td>
                  <td className="px-2 py-3 text-xs sm:text-sm">{fee["fees_type."].name || '-'}</td>
                  <td className="px-2 py-3 text-xs sm:text-sm hidden sm:table-cell">{formatDate(fee.due_date)}</td>
                  <td className="px-2 py-3">
                    {normalizeStatus(fee.status) === 'Paid' ? (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">Paid</span>
                    ) : normalizeStatus(fee.status) === 'Partial' ? (
                      <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs">Partial</span>
                    ) : (
                      <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">Unpaid</span>
                    )}
                  </td>
                  <td className="px-2 py-3 text-xs sm:text-sm">
                    <div className="font-medium">{formatAmount(fee.amount)}</div>
                    {fee.fine && Number(fee.fine.decimal) > 0 ? (
                      <div className="text-red-600 text-xs">+ {formatAmount(fee.fine)}</div>
                    ) : null}
                  </td>
                  <td className="px-2 py-3 text-xs sm:text-sm hidden lg:table-cell">{fee.payment || '-'}</td>
                  <td className="px-2 py-3 text-xs sm:text-sm hidden md:table-cell">{fee.payment_mode || '-'}</td>
                  <td className="px-2 py-3 text-xs sm:text-sm hidden lg:table-cell">{formatDate(fee.payment_date)}</td>
                  <td className="px-2 py-3 text-[#4E99AD] text-xs sm:text-sm hidden xl:table-cell">{formatAmount(fee.discount)}</td>
                  <td className="px-2 py-3 text-red-600 text-xs sm:text-sm hidden xl:table-cell">{formatAmount(fee.fine)}</td>
                  <td className="px-2 py-3 text-green-600 text-xs sm:text-sm hidden md:table-cell">{formatAmount(fee.paid)}</td>
                  <td className="px-2 py-3 text-orange-600 font-semibold text-xs sm:text-sm">{formatAmount(fee.balance)}</td>
                  <td className="px-2 py-3">
                    {normalizeStatus(fee.status) === 'Paid' ? (
                      <button
                        className="text-[#4E99AD] hover:text-[#4E99AD]/80 cursor-pointer"
                        onClick={() => onPrintReceipt(fee.id)}
                        title="Print Receipt"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        className="bg-[#4E99AD] hover:bg-[#4E99AD]/90 text-white px-2 py-1 rounded text-xs cursor-pointer"
                        onClick={() => onOfflinePayment(fee)}
                      >
                        Pay
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
