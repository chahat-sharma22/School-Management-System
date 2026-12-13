"use client";
import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { HiTrash } from "react-icons/hi";
import {
  shareContent,
  fetchClasses,
  fetchStudents,
  fetchTeachers,
  fetchParents
} from "@/lib/api/download-center/upload-share-content";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShare: (shareData: ShareFormData) => void;
  fileName: string;
  contentIds: number[];
}

interface ShareFormData {
  title: string;
  shareDate: string;
  validUpto: string;
  description: string;
  sendTo: "group" | "class" | "individual";
  recipients: string[];
  classId?: number;
  contentId: number[];
  individual_pair?: { user: string; role: string }[];
}

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, onShare, contentIds, fileName }) => {
  const { t } = useTranslation();

  const [formData, setFormData] = useState<ShareFormData>({
    contentId: contentIds,
    title: "",
    shareDate: "",
    validUpto: "",
    description: "",
    sendTo: "group",
    recipients: [],
    classId: undefined,
    individual_pair: []
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);

  const [individualType, setIndividualType] = useState<string>("");
  const [individualSearch, setIndividualSearch] = useState<string>("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<any | null>(null);
  const [selectedGuardians, setSelectedGuardians] = useState<any | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);

  const staticGroupRoles = [
    { id: "Student", name: "Students" },
    { id: "Parent", name: "Guardians" },
    { id: "IT Admin", name: "IT Admin" },
    { id: "Teacher", name: "Teacher" },
    { id: "Accountant", name: "Accountant" },
    { id: "Librarian", name: "Librarian" },
    { id: "Receptionist", name: "Receptionist" },
    { id: "Super Admin", name: "Super Admin" }
  ];

  useEffect(() => {
    setFormData((prev) => ({ ...prev, contentId: contentIds }));
  }, [contentIds]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSendToChange = (value: "group" | "class" | "individual") => {
    setFormData((prev) => ({
      ...prev,
      sendTo: value,
      recipients: [],
      classId: undefined
    }));
    setSections([]);
    setErrors({});
    setIndividualType("");
    setIndividualSearch("");
    setSearchResults([]);
    if (value === "class") {
      fetchClasses().then((res) => {
        setClasses(res || []);
      });
    }
  };

  const handleClassChange = (classId: number) => {
    const selectedClass = classes.find((cls) => cls.id === classId);
    setFormData((prev) => ({
      ...prev,
      classId,
      recipients: []
    }));
    setSections(selectedClass ? selectedClass["sections."] || [] : []);
  };

  const handleRecipientChange = (recipientId: string | number) => {
    const id = recipientId.toString();
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.includes(id) ? prev.recipients.filter((r) => r !== id) : [...prev.recipients, id]
    }));
  };

  const handleRecipientChangeClass = (recipientId: number) => {
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.includes(recipientId.toString())
        ? prev.recipients.filter((r) => r !== recipientId.toString())
        : [...prev.recipients, recipientId.toString()]
    }));
  };

  useEffect(() => {
    if (individualType === "Student" && individualSearch.trim().length >= 1 && !isSelecting) {
      const timeout = setTimeout(() => {
        fetchStudents(individualSearch).then((res) => {
          setSearchResults(res || []);
        });
      }, 400);
      return () => clearTimeout(timeout);
    } else if (individualType === "Parent" && individualSearch.trim().length >= 1 && !isSelecting) {
      const timeout = setTimeout(() => {
        fetchParents(individualSearch).then((res) => {
          setSearchResults(res || []);
        });
      }, 400);
      return () => clearTimeout(timeout);
    } else if (
      !(individualType === "Student" || individualType === "Parent") &&
      individualSearch.trim().length >= 1 &&
      !isSelecting
    ) {
      const timeout = setTimeout(() => {
        fetchTeachers(individualSearch, individualType).then((res) => {
          setSearchResults(res || []);
        });
      }, 400);
      return () => clearTimeout(timeout);
    } else {
      setSearchResults([]);
    }
  }, [individualSearch, individualType]);

  const handleSelectStudent = (student: any) => {
    setIsSelecting(true);
    setSelectedStudent(student);
    setIndividualSearch(`${student.first_name} ${student.last_name}`);
    setSearchResults([]);
    setTimeout(() => setIsSelecting(false), 300);
  };

  const handleSelectGuardian = (guardian: any) => {
    setIsSelecting(true);
    setSelectedGuardians(guardian);
    setIndividualSearch(`${guardian.guardian_name}`);
    setSearchResults([]);
    setTimeout(() => setIsSelecting(false), 300);
  };

  const handleSelectTeacher = (teacher: any) => {
    setIsSelecting(true);
    setSelectedTeacher(teacher);
    setIndividualSearch(`${teacher.first_name} ${teacher.last_name}`);
    setSearchResults([]);
    setTimeout(() => setIsSelecting(false), 300);
  };

  const handleAddIndividual = () => {
    if (individualType && individualSearch) {
      if (individualType === "Student" && selectedStudent) {
        const recipient = `${selectedStudent.first_name} ${selectedStudent.last_name} (${selectedStudent.id}) (Student)`;
        const user = `${selectedStudent.id}`;
        if (!formData.recipients.includes(recipient)) {
          setFormData((prev) => ({
            ...prev,
            recipients: [...prev.recipients, recipient],
            individual_pair: [...(prev.individual_pair || []), { user: user, role: individualType }]
          }));
        }
        setSelectedStudent(null);
        setIndividualSearch("");
        setSearchResults([]);
      } else if (individualType === "Parent" && selectedGuardians) {
        const recipient = `${selectedGuardians.guardian_name} (Guardian)`;
        const user = `${selectedGuardians.id}`;
        if (!formData.recipients.includes(recipient)) {
          setFormData((prev) => ({
            ...prev,
            recipients: [...prev.recipients, recipient],
            individual_pair: [...(prev.individual_pair || []), { user: user, role: individualType }]
          }));
        }
        setSelectedGuardians(null);
        setIndividualSearch("");
        setSearchResults([]);
      } else if (!(individualType === "Student" || individualType === "Parent") && selectedTeacher) {
        const recipient = `${selectedTeacher.first_name} ${selectedTeacher.last_name} (${selectedTeacher.staff_id}) (${individualType.charAt(0).toUpperCase() + individualType.slice(1)})`;
        const user = `${selectedTeacher.id}`;
        if (!formData.recipients.includes(recipient)) {
          setFormData((prev) => ({
            ...prev,
            recipients: [...prev.recipients, recipient],
            individual_pair: [...(prev.individual_pair || []), { user: user, role: individualType }]
          }));
        }
        setSelectedTeacher(null);
        setIndividualSearch("");
        setSearchResults([]);
      } else {
        if (!formData.recipients.includes(individualType)) {
          setFormData((prev) => ({
            ...prev,
            recipients: [...prev.recipients, individualType],
            individual_pair: [...(prev.individual_pair || []), { user: individualType, role: individualType }]
          }));
        }
        setIndividualType("");
        setIndividualSearch("");
        setSearchResults([]);
      }
    }
  };

  const handleRemoveIndividual = (recipient: string) => {
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.filter((r) => r !== recipient)
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.title.trim()) {
      newErrors.title = t("shareModal.errors.title");
    }
    if (!formData.shareDate) {
      newErrors.shareDate = t("shareModal.errors.shareDate");
    }
    if (formData.sendTo === "group" || formData.sendTo === "individual") {
      if (formData.recipients.length === 0) {
        newErrors.recipients = t("shareModal.errors.recipients");
      }
    }
    if (formData.sendTo === "class") {
      if (!formData.classId) {
        newErrors.classId = t("shareModal.errors.classId");
      }
      if (formData.recipients.length === 0) {
        newErrors.recipients = t("shareModal.errors.recipientsSection");
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (validateForm()) {
      try {
        const response = await shareContent(formData);

        if (response) {
          toast.custom((tItem) => (
            <Toast type="success" message={t("shareModal.toast.success")} onClose={() => toast.dismiss(tItem.id)} />
          ));
          onShare(formData);

          setFormData({
            title: "",
            shareDate: "",
            validUpto: "",
            description: "",
            sendTo: "group",
            recipients: [],
            classId: undefined,
            contentId: contentIds,
            individual_pair: []
          });
          setSections([]);
          setErrors({});
          setIndividualType("");
          setIndividualSearch("");
          setSearchResults([]);
        } else {
          console.error("Error sharing content");
        }
      } catch (error) {
        console.error("Error sharing content:", error);
      }
    }
  };

  const handleClose = () => {
    setFormData({
      title: "",
      shareDate: "",
      validUpto: "",
      description: "",
      sendTo: "group",
      recipients: [],
      classId: undefined,
      contentId: contentIds,
      individual_pair: []
    });
    setSections([]);
    setErrors({});
    setIndividualType("");
    setIndividualSearch("");
    setSearchResults([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-4 ">
          <h2 className="text-lg font-medium text-gray-900">{t("shareModal.title")}</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] flex gap-6">
          <div className="flex-1 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("shareModal.leftSection.titleLabel")} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("shareModal.leftSection.shareDateLabel")} <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="shareDate"
                  value={formData.shareDate}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                />
                {errors.shareDate && <p className="text-red-500 text-xs mt-1">{errors.shareDate}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("shareModal.leftSection.validUptoLabel")}
                </label>
                <input
                  type="date"
                  name="validUpto"
                  value={formData.validUpto}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("shareModal.leftSection.descriptionLabel")}
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD] resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {contentIds.length > 1
                  ? t("shareModal.leftSection.selectedDocuments")
                  : t("shareModal.leftSection.selectedDocument")}
              </label>
              <div className="bg-gray-50 border rounded-md p-3">
                <span className="text-[#4E99AD] text-sm font-medium">{fileName}</span>
              </div>
            </div>
          </div>

          <div className="w-80 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("shareModal.rightSection.sendToLabel")} <span className="text-red-500">*</span>
              </label>
              <div className="flex space-x-4">
                {(["group", "class", "individual"] as const).map((option) => (
                  <label key={option} className="flex items-center">
                    <input
                      type="radio"
                      name="sendTo"
                      checked={formData.sendTo === option}
                      onChange={() => handleSendToChange(option)}
                      className="mr-2 text-[#4E99AD] focus:ring-[#4E99AD]"
                    />
                    <span className="text-sm capitalize">{t(`shareModal.rightSection.${option}`)}</span>
                  </label>
                ))}
              </div>
            </div>

            {formData.sendTo === "group" && (
              <div className="bg-gray-50 p-4 rounded-md">
                <div className="space-y-2">
                  {staticGroupRoles.map((role) => (
                    <label key={role.id} className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={formData.recipients.includes(role.id)}
                        onChange={() => handleRecipientChange(role.id)}
                        className="mr-2 text-[#4E99AD] focus:ring-[#4E99AD]"
                      />
                      <span className="font-medium">{role.name}</span>
                    </label>
                  ))}
                </div>
                {errors.recipients && <p className="text-red-500 text-xs mt-1">{errors.recipients}</p>}
              </div>
            )}

            {formData.sendTo === "class" && (
              <div className="bg-gray-50 p-4 rounded-md h-[300px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("shareModal.rightSection.classLabel")} <span className="text-red-500">*</span>
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                  value={formData.classId || ""}
                  onChange={(e) => handleClassChange(Number(e.target.value))}
                >
                  <option value="">{t("shareModal.rightSection.selectPlaceholder")}</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
                {errors.classId && <p className="text-red-500 text-xs mt-1">{errors.classId}</p>}

                <div className="mt-2 h-[200px]">
                  <label className="block text-sm font-medium text-gray-700 mb-1 sticky top-0 bg-gray-50 z-10">
                    {t("shareModal.rightSection.sectionLabel")} <span className="text-red-500">*</span>
                  </label>
                  <div className="space-y-1 overflow-y-auto h-[170px]">
                    {sections.map((section) => (
                      <label key={section.id} className="flex items-center text-sm">
                        <input
                          type="checkbox"
                          checked={formData.recipients.includes(section.id.toString())}
                          onChange={() => handleRecipientChangeClass(section.id)}
                          className="mr-2 text-[#4E99AD] focus:ring-[#4E99AD]"
                        />
                        <span className="font-medium">{section.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {errors.recipients && <p className="text-red-500 text-xs mt-1">{errors.recipients}</p>}
              </div>
            )}

            {formData.sendTo === "individual" && (
              <div className="p-1 rounded-md">
                <div className="flex items-center mb-4" style={{ gap: 0, margin: 0 }}>
                  <select
                    className="w-1/3 border border-gray-300 focus:outline-none"
                    style={{
                      borderRadius: "8px 0 0 8px",
                      padding: "10px 6px",
                      fontSize: "13px"
                    }}
                    value={individualType}
                    onChange={(e) => setIndividualType(e.target.value)}
                  >
                    <option value="">{t("shareModal.rightSection.selectPlaceholder")}</option>
                    {staticGroupRoles
                      .filter((role) => role.id !== "Super Admin")
                      .map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                  </select>

                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder={t("shareModal.rightSection.searchPlaceholder")}
                      value={individualSearch}
                      onChange={(e) => setIndividualSearch(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none"
                      style={{
                        borderLeft: 0,
                        borderRight: 0,
                        borderRadius: 0,
                        height: "40px",
                        width: "100%"
                      }}
                    />
                    {individualType === "Student" && searchResults.length > 0 && (
                      <ul className="absolute left-0 right-0 bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto z-50">
                        {searchResults.map((student) => (
                          <li
                            key={student.id}
                            onClick={() => handleSelectStudent(student)}
                            className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
                          >
                            {student.first_name} {student.last_name} ({student.id})
                          </li>
                        ))}
                      </ul>
                    )}
                    {individualType === "Parent" && searchResults.length > 0 && (
                      <ul className="absolute left-0 right-0 bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto z-50">
                        {searchResults.map((guardian) => (
                          <li
                            key={guardian.id}
                            onClick={() => handleSelectGuardian(guardian)}
                            className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
                          >
                            {guardian.guardian_name}
                          </li>
                        ))}
                      </ul>
                    )}
                    {!(individualType === "Student" || individualType === "Parent") && searchResults.length > 0 && (
                      <ul className="absolute left-0 right-0 bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto z-50">
                        {searchResults.map((teacher) => (
                          <li
                            key={teacher.id}
                            onClick={() => handleSelectTeacher(teacher)}
                            className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer"
                          >
                            {teacher.first_name} {teacher.last_name}({teacher.staff_id})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    className="ml-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                    style={{ margin: 0, borderRadius: "0 8px 8px 0" }}
                    onClick={handleAddIndividual}
                  >
                    {t("shareModal.rightSection.addButton")}
                  </button>
                </div>

                <div className="bg-gray-50 p-4 rounded-md mt-4 h-[300px] flex flex-col">
                  <div className="flex-1 overflow-y-auto space-y-2">
                    {formData.recipients.map((recipient) => {
                      const role = staticGroupRoles.find((r) => r.id === recipient);
                      return (
                        <div key={recipient} className="flex items-center justify-between p-2 border-b border-gray-200">
                          <span className="text-sm font-medium">{role ? role.name : recipient}</span>
                          <button
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleRemoveIndividual(recipient)}
                          >
                            <HiTrash size={18} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {errors.recipients && <p className="text-red-500 text-xs mt-1">{errors.recipients}</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end space-x-3 p-4">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            {t("shareModal.footer.cancel")}
          </button>
          <button onClick={handleSubmit} className="px-6 py-2 bg-[#4E99AD] text-white rounded-md hover:bg-[#4E99AD]/80">
            {t("shareModal.footer.send")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
