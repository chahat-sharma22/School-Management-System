import { Modal } from "@/components/ui/Modal";
import { BsX } from "react-icons/bs";

export interface ModalConfig {
  type: "exam" | "subject" | "marks";
  title: string;
  examId?: number;
  fields: {
    label: string;
    key: string;
    type: "text" | "select" | "checkbox" | "radio" | "textarea" | "date" | "time" | "number";
    required?: boolean;
    readOnly?: boolean;
    value?: string;
    options?: { value: string; label: string }[];
    step?: string;
  }[];
  data: any[];
  onSave: () => void;
  onAddRow?: () => void;
  onRemoveRow?: (index: number) => void;
}

interface GenericModalProps {
  config: ModalConfig;
  onClose: () => void;
  loading: boolean;
  setData: (data: any[]) => void;
}

const GenericModal: React.FC<GenericModalProps> = ({ config, onClose, loading, setData }) => {
  const isMultiRow = config.type === "subject" || config.type === "marks";

  const handleInputChange = (index: number, key: string, value: any) => {
    const newData = [...config.data];
    newData[index] = { ...newData[index], [key]: value };
    setData(newData);
  };

  const renderField = (field: ModalConfig["fields"][0], index: number, rowData: any) => {
    const commonProps = {
      value: field.value || rowData[field.key] || "",
      onChange: (e: React.ChangeEvent<any>) => handleInputChange(index, field.key, field.type === "checkbox" ? e.target.checked : e.target.value),
      className: "mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]",
      required: field.required,
      readOnly: field.readOnly,
    };

    switch (field.type) {
      case "text":
      case "date":
      case "time":
      case "number":
        return <input type={field.type} step={field.step} {...commonProps} />;
      case "textarea":
        return <textarea {...commonProps} />;
      case "select":
        return (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {field.options?.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        );
      case "checkbox":
        return (
          <div className="flex items-center">
            <input type="checkbox" checked={rowData[field.key]} {...commonProps} className="h-4 w-4 text-[#4E99AD] border-gray-300 rounded focus:ring-2 focus:ring-[#4E99AD]" />
            <label className="ml-2 text-sm text-gray-700">{field.label}</label>
          </div>
        );
      case "radio":
        return (
          <div className="space-x-6">
            {field.options?.map(opt => (
              <label key={opt.value} className="inline-flex items-center">
                <input
                  type="radio"
                  value={opt.value}
                  checked={rowData[field.key] === opt.value}
                  onChange={() => handleInputChange(index, field.key, opt.value)}
                  className="h-4 w-4 text-[#4E99AD] border-gray-300 focus:ring-2 focus:ring-[#4E99AD]"
                />
                <span className="ml-2 text-sm text-gray-700">{opt.label}</span>
              </label>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <Modal isOpen={!!config} onClose={onClose} title={config.title} size={isMultiRow ? "full" : "lg"}>
      <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg">
        {isMultiRow ? (
          config.data.map((row, index) => (
            <div key={index} className="grid grid-cols-10 gap-2 items-center">
              {config.fields.map(field => (
                <div key={field.key} className={field.key === "examName" || field.key === "examGroupName" ? "col-span-2" : "col-span-1"}>
                  <label className="block text-sm font-semibold text-gray-700">{field.label}{field.required && !field.readOnly ? <span className="text-red-600">*</span> : ""}</label>
                  {renderField(field, index, row)}
                </div>
              ))}
              <div className="col-span-1 flex items-center justify-center mt-6">
                {config.onRemoveRow && (
                  <button onClick={() => config.onRemoveRow!(index)} className="text-red-600 hover:text-red-800">
                    <BsX size={20} />
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          config.fields.map(field => (
            <div key={field.key}>
              <label className="block text-sm font-semibold text-gray-700">{field.label}{field.required ? <span className="text-red-600">*</span> : ""}</label>
              {renderField(field, 0, config.data[0])}
            </div>
          ))
        )}
        <div className="flex justify-between">
          {isMultiRow && config.onAddRow && (
            <button onClick={config.onAddRow} className="px-4 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700">
              Add {config.type === "subject" ? "Exam Subject" : "Exam Marks"}
            </button>
          )}
          <button
            onClick={config.onSave}
            className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/90 disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {config.title.includes("Edit") ? "Update" : "Save"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default GenericModal;