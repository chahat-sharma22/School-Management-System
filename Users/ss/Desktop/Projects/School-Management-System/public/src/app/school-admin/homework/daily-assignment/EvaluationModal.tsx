import React, { useState } from "react";

interface EvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (marks: number, remark: string, evaluationDate: string) => void;
}

const EvaluationModal: React.FC<EvaluationModalProps> = ({ isOpen, onClose, onSave }) => {
  const [marks, setMarks] = useState<number>(0);
  const [remark, setRemark] = useState("");
  const [evaluationDate, setEvaluationDate] = useState("");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-sm bg-black/20">
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-4xl p-6 absolute"
        style={{ top: '80px', left: '260px' }}
      >
        <button
          className="absolute top-4 right-6 text-2xl text-gray-500 hover:text-gray-700"
          onClick={onClose}
          aria-label="Close"
        >
          &times;
        </button>
        <h2 className="text-2xl font-semibold mb-6">Daily Assignment Evaluation</h2>
        <div className="mb-6">
          <label className="block font-semibold mb-2" htmlFor="marks">
            Marks <span className="text-red-500">*</span>
          </label>
          <input
            id="marks"
            type="number"
            min="0"
            max="100"
            step="0.1"
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]/20"
            value={marks}
            onChange={e => setMarks(parseFloat(e.target.value) || 0)}
            required
            placeholder="Enter marks (0-100)"
          />
        </div>
        <div className="mb-6">
          <label className="block font-semibold mb-2" htmlFor="remark">Remark</label>
          <textarea
            id="remark"
            className="w-full border border-gray-300 rounded px-3 py-2 min-h-[100px] focus:outline-none focus:ring-2 focus:ring-[#4E99AD]/20"
            value={remark}
            onChange={e => setRemark(e.target.value)}
          />
        </div>
        <div className="mb-6">
          <label className="block font-semibold mb-2" htmlFor="evaluation-date">
            Evaluation Date <span className="text-red-500">*</span>
          </label>
          <input
            id="evaluation-date"
            type="date"
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#4E99AD]/20"
            value={evaluationDate}
            onChange={e => setEvaluationDate(e.target.value)}
            required
            placeholder="dd-mm-yyyy"
            pattern="\d{2}-\d{2}-\d{4}"
          />
        </div>
        <div className="flex justify-end">
          <button
            className="bg-[#4E99AD] text-white px-6 py-2 rounded hover:bg-[#4E99AD]/80 transition-colors"
            onClick={() => onSave(marks, remark, evaluationDate)}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default EvaluationModal;
