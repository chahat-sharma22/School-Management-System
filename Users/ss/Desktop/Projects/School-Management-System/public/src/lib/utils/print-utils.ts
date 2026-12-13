import { formatAmount, getFeeType, getClassSection, normalizeStatus, formatDate } from './fees-utils';

export const generateFeesReceipt = async (
  feeIds: number[], 
  fees: any[], 
  student: any, 
  classMap: Record<number, string>, 
  sectionMap: Record<number, string>, 
  feeTypeMap: Record<number, string>
) => {
  const selectedFeesData = fees.filter(fee => feeIds.includes(fee.id));
  
  // Calculate totals
  const grandTotal = selectedFeesData.reduce((total, fee) => {
    return total + Number(fee.amount?.decimal) + (Number(fee.fine?.decimal) || 0);
  }, 0);

  const data = JSON.parse(localStorage.getItem("tenant-storage") || "{}");
  const schoolEmail = data?.state?.currentTenant?.email;

  const totalPaid = selectedFeesData.reduce((total, fee) => {
    return total + (Number(fee.paid?.decimal) || 0);
  }, 0);
  
  const totalFine = selectedFeesData.reduce((total, fee) => {
    return total + (Number(fee.fine?.decimal) || 0);
  }, 0);
  
  const totalDiscount = selectedFeesData.reduce((total, fee) => {
    return total + (Number(fee.discount?.decimal) || 0);
  }, 0);
  
  const totalBalance = grandTotal - totalPaid + totalFine - totalDiscount;

  // Create HTML content for the receipt
  const receiptHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Fees Receipt</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          background: white;
        }
        .receipt-header {
          text-align: center;
          margin-bottom: 20px;
          border-bottom: 2px solid #333;
          padding-bottom: 15px;
        }
        .school-logo {
          font-size: 18px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 5px;
        }
        .school-name {
          font-size: 24px;
          font-weight: bold;
          margin: 10px 0;
        }
        .receipt-title {
          font-size: 20px;
          font-weight: bold;
          margin: 10px 0 5px 0;
        }
        .office-copy {
          font-size: 14px;
          color: #666;
          margin-bottom: 10px;
        }
        .header-info {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        .contact-info {
          text-align: right;
          font-size: 12px;
          line-height: 1.4;
        }
        .date {
          font-size: 14px;
          font-weight: bold;
        }
        .student-info {
          background: #f8f9fa;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 5px;
        }
        .student-info h3 {
          margin: 0 0 10px 0;
          color: #333;
        }
        .student-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          font-size: 14px;
        }
        .fees-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 12px;
        }
        .fees-table th,
        .fees-table td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        .fees-table th {
          background-color: #f2f2f2;
          font-weight: bold;
        }
        .fees-table .amount {
          text-align: right;
        }
        .status-paid {
          background-color: #d4edda;
          color: #155724;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
        }
        .status-partial {
          background-color: #fff3cd;
          color: #856404;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
        }
        .status-unpaid {
          background-color: #f8d7da;
          color: #721c24;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
        }
        .totals-section {
          margin-top: 20px;
          border-top: 2px solid #333;
          padding-top: 15px;
        }
        .totals-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .totals-table td {
          padding: 8px;
          border: 1px solid #ddd;
        }
        .totals-table .label {
          font-weight: bold;
          background-color: #f2f2f2;
        }
        .totals-table .amount {
          text-align: right;
          font-weight: bold;
        }
        .grand-total {
          background-color: #e9ecef;
          font-size: 16px;
        }
        .page-footer {
          position: fixed;
          bottom: 20px;
          right: 20px;
          font-size: 12px;
          color: #666;
        }
        @media print {
          body { margin: 0; }
          .page-footer { position: fixed; }
        }
      </style>
    </head>
    <body>
      <div class="receipt-header">
        <div class="school-logo">SMART SCHOOL</div>
        <div class="school-name">${data?.state?.currentTenant?.name}</div>
        <div class="receipt-title">Fees Receipt</div>
        <div class="office-copy">Office Copy</div>
      </div>

      <div class="header-info">
        <div class="date">Date: ${new Date().toLocaleDateString()}</div>
        <div class="contact-info">
          Email: ${schoolEmail}
        </div>
      </div>

      <div class="student-info">
        <h3>Student Information</h3>
        <div class="student-details">
          <div><strong>Name:</strong> ${student?.first_name} ${student?.last_name} (${student?.admission_no})</div>
          <div><strong>Father Name:</strong> ${student?.father_name || student?.parents_name || '-'}</div>
          <div><strong>Class:</strong> ${getClassSection(student, classMap, sectionMap)}</div>
          <div><strong>Mobile:</strong> ${student?.mobile_number || '-'}</div>
        </div>
      </div>

      <table class="fees-table">
        <thead>
          <tr>
            <th>Fees</th>
            <th>Due Date</th>
            <th>Status</th>
            <th>Amount</th>
            <th>Payment ID</th>
            <th>Mode</th>
            <th>Date</th>
            <th>Paid</th>
            <th>Fine</th>
            <th>Discount</th>
            <th>Balance</th>
          </tr>
        </thead>
        <tbody>
          ${selectedFeesData.map(fee => {
            const status = normalizeStatus(fee.status);
            const statusClass = status === 'Paid' ? 'status-paid' : 
                              status === 'Partial' ? 'status-partial' : 'status-unpaid';
            
            return `
              <tr>
                <td>${getFeeType(fee.fees_type, feeTypeMap)} (${fee.fees_type})</td>
                <td>${formatDate(fee.due_date)}</td>
                <td><span class="${statusClass}">${status}</span></td>
                <td class="amount">${formatAmount(fee.amount)}${fee.fine && Number(fee.fine.decimal) > 0 ? ` + ${formatAmount(fee.fine)}` : ''}</td>
                <td>${fee.payment || '-'}</td>
                <td>${fee.payment_mode || '-'}</td>
                <td>${formatDate(fee.payment_date)}</td>
                <td class="amount">${formatAmount(fee.paid)}</td>
                <td class="amount">${formatAmount(fee.fine)}</td>
                <td class="amount">${formatAmount(fee.discount)}</td>
                <td class="amount">${formatAmount(fee.balance)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <div class="totals-section">
        <table class="totals-table">
          <tr class="grand-total">
            <td class="label">Grand Total</td>
            <td class="amount">${formatAmount(grandTotal)}</td>
            <td class="label">Paid</td>
            <td class="amount">${formatAmount(totalPaid)}</td>
            <td class="label">Fine</td>
            <td class="amount">${formatAmount(totalFine)}</td>
            <td class="label">Discount</td>
            <td class="amount">${formatAmount(totalDiscount)}</td>
            <td class="label">Balance</td>
            <td class="amount">${formatAmount(totalBalance)}</td>
          </tr>
        </table>
      </div>

      <div class="page-footer">1/1</div>
    </body>
    </html>
  `;

  // Create a new window and print
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(receiptHTML);
    printWindow.document.close();
    
    // Wait for content to load, then trigger print
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 500);
    };
  }
};
