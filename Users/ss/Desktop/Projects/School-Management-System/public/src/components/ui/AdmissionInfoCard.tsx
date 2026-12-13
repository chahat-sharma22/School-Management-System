import React from 'react';
// import { Admission } from '@/lib/api/admissions';

interface AdmissionInfoCardProps {
  admission: Record<string, unknown>;
}

const AdmissionInfoCard: React.FC<AdmissionInfoCardProps> = ({ admission }) => {
  return (
    <div className="p-4 border rounded bg-white shadow-sm">
      <div className="mb-2">
        <span className="font-semibold">Student Name:</span> {String(admission.studentName ?? '')}
      </div>
      <div className="mb-2">
        <span className="font-semibold">Admission Date:</span> {String(admission.admissionDate ?? '')}
      </div>
      <div className="mb-2">
        <span className="font-semibold">Status:</span> {String(admission.status ?? '')}
      </div>
      <div className="mb-2">
        <span className="font-semibold">Course:</span> {String(admission.course ?? '')}
      </div>
      {typeof admission.notes === 'string' && admission.notes && (
        <div className="mb-2">
          <span className="font-semibold">Notes:</span> {admission.notes}
        </div>
      )}
      {typeof admission.created_at === 'string' && admission.created_at && (
        <div className="mb-2 text-xs text-gray-500">
          <span>Created at: {admission.created_at}</span>
        </div>
      )}
      {typeof admission.updated_at === 'string' && admission.updated_at && (
        <div className="mb-2 text-xs text-gray-500">
          <span>Updated at: {admission.updated_at}</span>
        </div>
      )}
    </div>
  );
};

export default AdmissionInfoCard; 