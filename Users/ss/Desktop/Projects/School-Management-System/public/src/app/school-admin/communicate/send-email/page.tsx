// SendEmail.tsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import PresentationEditor from "@/components/ui/Editor";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import { Checkbox } from "@mui/material";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next"; // Added
import {
  loadTemplates,
  loadClasses,
  loadSections,
  fetchStaff,
  fetchStudents,
  fetchBirthdayPeople,
  submitGroupEmail,
  submitClassEmail,
  submitIndividualEmail,
  submitBirthdayEmail,
  Template,
  Class,
  Section,
  StaffMember,
  Student,
  Parent,
  Recipient,
  BirthdayPerson
} from "@/shared/services/communication/sendemail";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

interface BirthdayPeople {
  students: Recipient[];
  guardians: Recipient[];
  staff: Recipient[];
}

const SendEmail: React.FC = () => {
  const { t } = useTranslation(); // Initialize
  const router = useRouter();
  const searchParams = new URLSearchParams(window.location.search);
  const id = searchParams.get("id");
  const mode = searchParams.get("mode");
  const editMode = mode === "edit";
  const readOnlyMode = mode === "view";
  const [scheduledData, setScheduledData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("Group");
  const [previousTab, setPreviousTab] = useState<string | null>(null);
  const [emailTemplate, setEmailTemplate] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentName, setAttachmentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const initialRecipients = {
    "IT Admin": false,
    Teacher: false,
    Accountant: false,
    Librarian: false,
    Receptionist: false,
    "Super Admin": false,
    Parent: false,
    Student: false
  };
  const [recipients, setRecipients] = useState<Record<string, boolean>>(initialRecipients);
  const [selectedClass, setSelectedClass] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndividuals, setSelectedIndividuals] = useState<Recipient[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [classes, setClasses] = useState<Class[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [classLoading, setClassLoading] = useState(false);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [sendOption, setSendOption] = useState("now");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentLoading, setStudentLoading] = useState(false);
  const [selectedSearch, setSelectedSearch] = useState("");
  const [birthdayPeople, setBirthdayPeople] = useState<BirthdayPeople>({ students: [], guardians: [], staff: [] });
  const [birthdayLoading, setBirthdayLoading] = useState(false);
  const [includeBirthdayStudents, setIncludeBirthdayStudents] = useState(false);
  const [includeBirthdayGuardians, setIncludeBirthdayGuardians] = useState(false);
  const [includeBirthdayStaff, setIncludeBirthdayStaff] = useState(false);
    const actions = getModuleActions("Communicate", "Send Email")

  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const groupRoles = [
    { id: "IT Admin", label: t("sendEmail.roles.itAdmin") },
    { id: "Teacher", label: t("sendEmail.roles.teacher") },
    { id: "Accountant", label: t("sendEmail.roles.accountant") },
    { id: "Librarian", label: t("sendEmail.roles.librarian") },
    { id: "Receptionist", label: t("sendEmail.roles.receptionist") },
    { id: "Super Admin", label: t("sendEmail.roles.superAdmin") },
    { id: "Parent", label: t("sendEmail.roles.parent") },
    { id: "Student", label: t("sendEmail.roles.student") }
  ];

  const staffRoles = groupRoles.filter((role) => !["Parent", "Student"].includes(role.id));

  useEffect(() => {
    if (previousTab) {
      switch (previousTab) {
        case "Group":
        case "Today's Birthday":
          setRecipients(initialRecipients);
          setIncludeBirthdayStudents(false);
          setIncludeBirthdayGuardians(false);
          setIncludeBirthdayStaff(false);
          break;
        case "Class":
          setRecipients(initialRecipients);
          setSelectedClass("");
          break;
        case "Individual":
          setSelectedIndividuals([]);
          setSearchQuery("");
          setSelectedSearch("");
          setSelectedCategory("");
          break;
      }
    }
  }, [previousTab]);

  useEffect(() => {
    const initData = async () => {
      setClassLoading(true);
      const loadedClasses = await loadClasses();
      setClasses(loadedClasses);
      if (loadedClasses.length > 0) {
        setSelectedClass(loadedClasses[0].id.toString());
      }
      setClassLoading(false);

      const loadedTemplates = await loadTemplates();
      setTemplates(loadedTemplates);
    };
    initData();
  }, []);

  useEffect(() => {
    if ((readOnlyMode || editMode) && id) {
      const fetchScheduled = async () => {
        setLoading(true);
        try {
          const response = await fetch(
            `${BASE_URL}/api/communication/scheduled-email/${id}?tenant_id=${localStorage.getItem("tenantIDs")}`
          );
          if (!response.ok) throw new Error(t("sendEmail.errors.loadFailed"));
          const apiData = await response.json();
          if (!apiData.success) throw new Error(apiData.error || t("sendEmail.errors.loadFailed"));

          const data = apiData.email;
          setScheduledData(data);
          setTitle(data.subject || "");
          setMessage(data.message || "");

          const template = templates.find((t) => t.title === data.template_name);
          setEmailTemplate(template ? template.id.toString() : "");

          const dateStr = data.scheduled_date;
          const date = new Date(dateStr);
          setScheduleDate(date.toISOString().split("T")[0]);
          setScheduleTime(date.toTimeString().split(" ")[0].slice(0, 5));
          setSendOption("schedule");

          if (data.attachment_filename) {
            setAttachmentName(data.attachment_filename);
          }
          setAttachment(null);

          const type = data.recipient_type?.toLowerCase().trim() || "";
          let tab = "Group";
          if (type === "group") tab = "Group";
          else if (type === "individual") tab = "Individual";
          else if (type === "class") tab = "Class";
          else if (type === "birthday") tab = "Today's Birthday";
          setActiveTab(tab);

          if (tab === "Group") {
            const newRec = { ...initialRecipients };
            (data.selected_roles || []).forEach((role: string) => {
              if (role in newRec) (newRec as any)[role] = true;
            });
            setRecipients(newRec);
          } else if (tab === "Class") {
            setSelectedClass(data.class_id?.toString() || "");
            const newRec = { ...initialRecipients };
            newRec["Student"] = data.send_to_students || false;
            newRec["Parent"] = data.send_to_guardians || false;
            setRecipients(newRec);
          } else if (tab === "Individual") {
            setSelectedIndividuals(
              (data.recipients || []).map((r: any) => ({
                name: r.name,
                email: r.email,
                type: r.type || "staff"
              }))
            );
            setSelectedCategory("");
          } else if (tab === "Today's Birthday") {
            setIncludeBirthdayStudents(data.include_students || false);
            setIncludeBirthdayGuardians(data.include_guardians || false);
            setIncludeBirthdayStaff(data.include_staff || false);
          }
        } catch (error) {
          console.error("Error fetching scheduled email:", error);
          toast.error(t("sendEmail.errors.loadFailed"));
        } finally {
          setLoading(false);
        }
      };
      fetchScheduled();
    }
  }, [id, mode, templates, t]);

  useEffect(() => {
    if (selectedClass) {
      const loadSectionsAsync = async () => {
        setSectionLoading(true);
        const loadedSections = await loadSections(Number(selectedClass));
        setSections(loadedSections);
        setSectionLoading(false);
      };
      loadSectionsAsync();
    } else {
      setSections([]);
    }
  }, [selectedClass]);

  useEffect(() => {
    if (activeTab === "Class" && (readOnlyMode || editMode) && scheduledData && sections.length > 0) {
      const newRec = { ...recipients };
      (scheduledData.selected_sections || []).forEach((secId: number) => {
        newRec[`section-${secId}`] = true;
      });
      setRecipients(newRec);
    }
  }, [sections, scheduledData, activeTab]);

  useEffect(() => {
    if (selectedCategory && staffRoles.some((role) => role.id === selectedCategory)) {
      const fetchStaffAsync = async () => {
        setStaffLoading(true);
        const loadedStaff = await fetchStaff(selectedCategory);
        setStaff(loadedStaff);
        setStaffLoading(false);
      };
      fetchStaffAsync();
    } else {
      setStaff([]);
      setStaffLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    if (selectedCategory === "Student" || selectedCategory === "Parent") {
      const fetchStudentsAsync = async () => {
        setStudentLoading(true);
        const loadedStudents = await fetchStudents();
        setStudents(loadedStudents);
        setStudentLoading(false);
      };
      fetchStudentsAsync();
    } else {
      setStudents([]);
      setStudentLoading(false);
    }
  }, [selectedCategory]);

  const allParents = useMemo(() => {
    const parentSet = new Set<number>();
    const parents: Parent[] = [];
    students.forEach((student) => {
      student["parents."]?.forEach((parentObj: any) => {
        if (parentObj.id && !parentSet.has(parentObj.id)) {
          const name = parentObj.father_name || parentObj.mother_name || parentObj.guardian_name || "";
          const email = parentObj.father_email || parentObj.mother_email || parentObj.guardian_email || "";
          if (name && email) {
            parentSet.add(parentObj.id);
            const relation = parentObj.father_name ? "Father" : parentObj.mother_name ? "Mother" : "Guardian";
            parents.push({
              id: parentObj.id,
              name,
              email,
              relation,
              student: {
                id: student.id,
                name: `${student.first_name} ${student.last_name || ""}`,
                email: student.email || ""
              }
            });
          }
        }
      });
    });
    return parents;
  }, [students]);

  useEffect(() => {
    if (activeTab === "Today's Birthday") {
      const fetchBirthdayAsync = async () => {
        setBirthdayLoading(true);
        const loadedBirthday = await fetchBirthdayPeople();
        setBirthdayPeople(loadedBirthday);
        setBirthdayLoading(false);
      };
      fetchBirthdayAsync();
      if (!readOnlyMode && !editMode) {
        setIncludeBirthdayStudents(false);
        setIncludeBirthdayGuardians(false);
        setIncludeBirthdayStaff(false);
      }
    }
  }, [activeTab]);

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (readOnlyMode) return;
    const templateId = e.target.value;
    setEmailTemplate(templateId);
    const selectedTemplate = templates.find((template) => template.id.toString() === templateId);
    if (selectedTemplate) {
      setTitle(selectedTemplate.title);
      setMessage(selectedTemplate.message);
    } else {
      setTitle("");
      setMessage("");
    }
  };

  useEffect(() => {
    if (activeTab === "Today's Birthday" && !(readOnlyMode || editMode)) {
      setAttachment(null);
      setAttachmentName("");
      return;
    }
    if (emailTemplate && !(readOnlyMode || editMode)) {
      const template = templates.find((t) => t.id.toString() === emailTemplate);
      setAttachmentName(template?.attachment_filename || "");
      setAttachment(null);
    } else if (!(readOnlyMode || editMode)) {
      setAttachment(null);
      setAttachmentName("");
    }
  }, [emailTemplate, activeTab, readOnlyMode, editMode, templates]);

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnlyMode) return;
    if (event.target.files && event.target.files[0]) {
      setAttachment(event.target.files[0]);
      setAttachmentName(event.target.files[0].name);
    }
  };

  const handleRecipientChange = (id: string) => {
    if (readOnlyMode) return;
    setRecipients((prev) => ({
      ...prev,
      [id]: !(prev[id] || false)
    }));
  };

  const handleAddStaffMember = (staffMember: StaffMember) => {
    if (readOnlyMode) return;
    if (!staffMember.email) {
      toast.error(t("sendEmail.errors.noEmail"));
      return;
    }
    const fullName = `${staffMember.first_name} ${staffMember.last_name}`;
    const recipient: Recipient = { name: fullName, email: staffMember.email, type: selectedCategory };
    if (!selectedIndividuals.some((r) => r.name === fullName && r.type === selectedCategory)) {
      setSelectedIndividuals([...selectedIndividuals, recipient]);
    }
    setSearchQuery("");
  };

  const handleAddStudent = (student: Student) => {
    if (readOnlyMode) return;
    if (!student.email) {
      toast.error(t("sendEmail.errors.noEmail"));
      return;
    }
    const studentName = `${student.first_name} ${student.last_name || ""}`;
    const studentRecipient: Recipient = { name: studentName, email: student.email, type: "Student" };
    if (!selectedIndividuals.some((r) => r.name === studentName && r.type === "Student")) {
      setSelectedIndividuals([...selectedIndividuals, studentRecipient]);
    }
    setSearchQuery("");
  };

  const handleAddParent = (parent: Parent) => {
    if (readOnlyMode) return;
    if (!parent.email) {
      toast.error(t("sendEmail.errors.noEmail"));
      return;
    }
    const parentRecipient: Recipient = { name: parent.name, email: parent.email, type: "Parent" };
    if (!selectedIndividuals.some((r) => r.name === parent.name && r.type === "Parent")) {
      setSelectedIndividuals((prev) => [...prev, parentRecipient]);
    }
    setSearchQuery("");
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (readOnlyMode) return;
    if (!title || !message) {
      toast.error(t("sendEmail.errors.requiredFields"));
      return;
    }

    if (sendOption === "schedule" && (!scheduleDate || !scheduleTime)) {
      toast.error(t("sendEmail.errors.scheduleRequired"));
      return;
    }

    setLoading(true);
    try {
      let attachmentBase64: string | undefined = undefined;
      let attachmentFileName: string | undefined = undefined;

      if (attachment) {
        attachmentBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(attachment);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = (error) => reject(error);
        });
        attachmentBase64 = attachmentBase64.split(",")[1];
        attachmentFileName = attachment.name;
      }

      const templateName = templates.find((t) => t.id.toString() === emailTemplate)?.title || "";
      const tenantId = localStorage.getItem("tenantIDs");

      if (editMode) {
        let payload: any = {
          tenant_id: Number(tenantId),
          subject: title,
          message,
          message_html: message,
          use_html: true,
          template_name: templateName,
          use_queue: sendOption === "schedule"
        };

        if (sendOption === "schedule") {
          payload.scheduled_date = scheduleDate;
          payload.scheduled_time = scheduleTime;
        } else {
          payload.scheduled_date = null;
          payload.scheduled_time = null;
        }

        if (activeTab === "Group") {
          const roles = Object.keys(recipients).filter((k) => recipients[k]);
          payload.roles = roles;
        } else if (activeTab === "Class") {
          payload.class_id = Number(selectedClass);
          const sectionIds = Object.keys(recipients)
            .filter((k) => k.startsWith("section-") && recipients[k])
            .map((k) => Number(k.split("-")[1]));
          if (sectionIds.length > 0) payload.section_ids = sectionIds;
          payload.include_guardians = recipients.Parent || false;
          payload.include_students = recipients.Student || false;
        } else if (activeTab === "Individual") {
          payload.recipients = selectedIndividuals;
        } else if (activeTab === "Today's Birthday") {
          payload.include_students = includeBirthdayStudents;
          payload.include_guardians = includeBirthdayGuardians;
          payload.include_staff = includeBirthdayStaff;
        }

        if (attachmentBase64 && attachmentFileName) {
          payload.document_upload = attachmentBase64;
          payload.document_filename = attachmentFileName;
        }

        const response = await fetch(`${BASE_URL}/api/communication/update-scheduled-email/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error(t("sendEmail.errors.updateFailed"));
        toast.success(t("sendEmail.success.updated"));
        router.back();
      } else {
        if (activeTab === "Group") {
          await submitGroupEmail(
            recipients,
            title,
            message,
            emailTemplate,
            templates,
            sendOption,
            scheduleDate,
            scheduleTime,
            attachmentBase64,
            attachmentFileName
          );
          setRecipients(initialRecipients);
        } else if (activeTab === "Class") {
          await submitClassEmail(
            selectedClass,
            recipients,
            sections,
            title,
            message,
            emailTemplate,
            templates,
            sendOption,
            scheduleDate,
            scheduleTime,
            attachmentBase64,
            attachmentFileName
          );
          setSelectedClass("");
        } else if (activeTab === "Individual") {
          await submitIndividualEmail(
            selectedIndividuals,
            title,
            message,
            emailTemplate,
            templates,
            sendOption,
            scheduleDate,
            scheduleTime,
            attachmentBase64,
            attachmentFileName
          );
          setSelectedIndividuals([]);
        } else if (activeTab === "Today's Birthday") {
          await submitBirthdayEmail(
            includeBirthdayStudents,
            includeBirthdayGuardians,
            includeBirthdayStaff,
            title,
            message,
            emailTemplate,
            templates,
            sendOption,
            scheduleDate,
            scheduleTime,
            attachmentBase64,
            attachmentFileName
          );
          setIncludeBirthdayStudents(false);
          setIncludeBirthdayGuardians(false);
          setIncludeBirthdayStaff(false);
        }
        toast.success(t("sendEmail.success.sent"));
      }
    } catch (err: any) {
      console.error("Failed to send/update email:", err);
      toast.error(err.response?.data?.error || err.message || err.response?.error|| err?.error || t("sendEmail.errors.unknown"));
    } finally {
      setLoading(false);
    }
  };

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return staff.filter(
      (s) => `${s.first_name} ${s.last_name}`.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  }, [staff, searchQuery]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || selectedCategory !== "Student") return [];
    return students.filter((s) => {
      const displayName = `${s.first_name} ${s.last_name || ""}`;
      return displayName.toLowerCase().includes(q) && s.email;
    });
  }, [students, searchQuery, selectedCategory]);

  const filteredParents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || selectedCategory !== "Parent") return [];
    return allParents.filter((p) => p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q));
  }, [allParents, searchQuery, selectedCategory]);

  const filteredSelected = useMemo(() => {
    const q = selectedSearch.trim().toLowerCase();
    if (!q) return selectedIndividuals;
    return selectedIndividuals.filter((r) => r.name.toLowerCase().includes(q));
  }, [selectedIndividuals, selectedSearch]);

  const handleRemove = () => {
    if (readOnlyMode) return;
    setAttachment(null);
    setAttachmentName("");
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "Group":
        return (
          <div className="space-y-4 bg-gray-100 rounded-sm shadow-sm p-2 sm:p-4">
            <FormField label={t("sendEmail.labels.messageTo")} required>
              <div className="py-2 px-4">
                {groupRoles.map(({ id, label }) => (
                  <div key={id} className="flex items-center py-">
                    <Checkbox
                      id={id}
                      checked={recipients[id]}
                      onChange={() => handleRecipientChange(id)}
                      size="small"
                      disabled={readOnlyMode}
                    />
                    <label htmlFor={id} className="text-sm ml-2">
                      {label}
                    </label>
                  </div>
                ))}
              </div>
            </FormField>
          </div>
        );
      case "Individual":
        return (
          <div className="space-y-4">
            <FormField label={t("sendEmail.labels.messageTo")} required>
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full sm:w-1/3 p-2 border border-gray-300 rounded text-sm min-w-0"
                    disabled={readOnlyMode}
                  >
                    <option value="">{t("sendEmail.placeholders.selectCategory")}</option>
                    {groupRoles.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t("sendEmail.placeholders.searchByName")}
                    className="flex-1 p-2 border border-gray-300 rounded text-sm"
                    disabled={readOnlyMode}
                  />
                </div>

                {staffLoading ? (
                  <div className="text-center py-2 text-sm text-gray-500">{t("sendEmail.loading.staff")}</div>
                ) : selectedCategory &&
                  staffRoles.some((r) => r.id === selectedCategory) &&
                  filteredStaff.length === 0 &&
                  searchQuery.trim() ? (
                  <div className="text-center py-2 text-sm text-gray-500">{t("sendEmail.noResults.staff")}</div>
                ) : filteredStaff.length > 0 &&
                  staffRoles.some((r) => r.id === selectedCategory) &&
                  searchQuery.trim() ? (
                  <div className="border border-gray-300 rounded p-2 max-h-40 overflow-y-auto bg-white">
                    {filteredStaff.map((member) => {
                      const fullName = `${member.first_name} ${member.last_name}`;
                      return (
                        <div
                          key={member.id}
                          className="flex items-center p-2 hover:bg-gray-100 cursor-pointer rounded text-sm"
                          onClick={() => !readOnlyMode && handleAddStaffMember(member)}
                        >
                          <Checkbox
                            checked={selectedIndividuals.some(
                              (r) => r.name === fullName && r.type === selectedCategory
                            )}
                            size="small"
                            disabled={readOnlyMode}
                          />
                          <div className="ml-2">{fullName}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {studentLoading ? (
                  <div className="text-center py-2 text-sm text-gray-500">{t("sendEmail.loading.students")}</div>
                ) : selectedCategory === "Student" && filteredStudents.length === 0 && searchQuery.trim() ? (
                  <div className="text-center py-2 text-sm text-gray-500">{t("sendEmail.noResults.students")}</div>
                ) : selectedCategory === "Student" && filteredStudents.length > 0 && searchQuery.trim() ? (
                  <div className="border border-gray-300 rounded p-2 max-h-40 overflow-y-auto bg-white">
                    {filteredStudents.map((student) => {
                      const displayName = `${student.first_name} ${student.last_name || ""}`;
                      return (
                        <div
                          key={student.id}
                          className="flex items-center p-2 hover:bg-gray-100 cursor-pointer rounded text-sm"
                          onClick={() => !readOnlyMode && handleAddStudent(student)}
                        >
                          <Checkbox
                            checked={selectedIndividuals.some((r) => r.name === displayName && r.type === "Student")}
                            size="small"
                            disabled={readOnlyMode}
                          />
                          <div className="ml-2 flex-1 min-w-0">
                            <div className="truncate">{displayName}</div>
                            <div className="text-gray-500 text-xs">{student.admission_no}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {!studentLoading &&
                selectedCategory === "Parent" &&
                searchQuery.trim() &&
                filteredParents.length === 0 ? (
                  <div className="text-center py-2 text-sm text-gray-500">{t("sendEmail.noResults.parents")}</div>
                ) : selectedCategory === "Parent" && filteredParents.length > 0 && searchQuery.trim() ? (
                  <div className="border border-gray-300 rounded p-2 max-h-40 overflow-y-auto bg-white">
                    {filteredParents.map((parent) => (
                      <div
                        key={parent.id}
                        className="flex items-center p-2 hover:bg-gray-100 cursor-pointer rounded text-sm"
                        onClick={() => !readOnlyMode && handleAddParent(parent)}
                      >
                        <Checkbox
                          checked={selectedIndividuals.some((r) => r.name === parent.name && r.type === "Parent")}
                          size="small"
                          disabled={readOnlyMode}
                        />
                        <div className="ml-2 flex-1 min-w-0">
                          <div className="truncate">{parent.name}</div>
                          <div className="text-gray-500 text-xs">({parent.relation})</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {selectedIndividuals.length > 0 && (
                  <div className="border border-gray-300 rounded p-2 max-h-40 overflow-y-auto bg-gray-50">
                    <div className="mb-2">
                      <Input
                        type="text"
                        value={selectedSearch}
                        onChange={(e) => setSelectedSearch(e.target.value)}
                        placeholder={t("sendEmail.placeholders.searchSelected")}
                        className="w-full p-1 text-sm border border-gray-300 rounded"
                        disabled={readOnlyMode}
                      />
                    </div>
                    {filteredSelected.map((recipient) => (
                      <div
                        key={recipient.name}
                        className="flex items-center justify-between text-sm py-1 px-2 hover:bg-gray-100 rounded"
                      >
                        <span className="truncate flex-1 min-w-0">
                          {recipient.name} ({recipient.type})
                        </span>
                        {!readOnlyMode && (
                          <button
                            onClick={() =>
                              setSelectedIndividuals(selectedIndividuals.filter((r) => r.name !== recipient.name))
                            }
                            className="text-red-500 hover:text-red-700 text-xs ml-2 whitespace-nowrap"
                          >
                            {t("sendEmail.actions.remove")}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </FormField>
          </div>
        );
      case "Class":
        return (
          <div className="space-y-4">
            <FormField label={t("sendEmail.labels.messageTo")} required>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded text-sm"
                disabled={classLoading || readOnlyMode}
              >
                <option value="">{t("sendEmail.placeholders.selectClass")}</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id.toString()}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="flex flex-col lg:flex-row gap-4 bg-gray-100 rounded-sm p-2 sm:p-4">
              <FormField label={t("sendEmail.labels.sections")} className="flex-1">
                <div className="space-y-2">
                  {sections.map((sec) => (
                    <div key={sec.id} className="flex items-center py-1">
                      <Checkbox
                        id={`section-${sec.id}`}
                        checked={recipients[`section-${sec.id}`] || false}
                        onChange={() => handleRecipientChange(`section-${sec.id}`)}
                        size="small"
                        disabled={readOnlyMode}
                      />
                      <label htmlFor={`section-${sec.id}`} className="ml-2 text-sm">
                        {sec.name}
                      </label>
                    </div>
                  ))}
                </div>
              </FormField>

              <FormField label={t("sendEmail.labels.sendTo")} className="flex-1">
                <div className="space-y-2">
                  <div className="flex items-center py-1">
                    <Checkbox
                      id="Student"
                      checked={recipients.Student}
                      onChange={() => handleRecipientChange("Student")}
                      size="small"
                      disabled={readOnlyMode}
                    />
                    <label htmlFor="Student" className="ml-2 text-sm">
                      {t("sendEmail.roles.student")}
                    </label>
                  </div>
                  <div className="flex items-center py-1">
                    <Checkbox
                      id="Parent"
                      checked={recipients.Parent}
                      onChange={() => handleRecipientChange("Parent")}
                      size="small"
                      disabled={readOnlyMode}
                    />
                    <label htmlFor="Parent" className="ml-2 text-sm">
                      {t("sendEmail.roles.parent")}
                    </label>
                  </div>
                </div>
              </FormField>
            </div>
          </div>
        );
      case "Today's Birthday":
        return (
          <div className="space-y-4">
            <FormField label={t("sendEmail.labels.messageTo")} required>
              <div className="py-2 px-4 space-y-4 bg-gray-100 rounded-sm shadow-sm">
                {birthdayLoading ? (
                  <div className="text-center py-4 text-sm text-gray-500">{t("sendEmail.loading.birthdays")}</div>
                ) : (
                  <>
                    {birthdayPeople.students.length === 0 &&
                    birthdayPeople.guardians.length === 0 &&
                    birthdayPeople.staff.length === 0 ? (
                      <div className="text-center py-4 text-sm text-gray-500">{t("sendEmail.noResults.birthdays")}</div>
                    ) : (
                      <>
                        {birthdayPeople.students.length > 0 && (
                          <div>
                            <div className="flex items-center mb-2">
                              <Checkbox
                                checked={includeBirthdayStudents}
                                onChange={(e) => !readOnlyMode && setIncludeBirthdayStudents(e.target.checked)}
                                size="small"
                                disabled={readOnlyMode}
                              />
                              <label className="text-sm ml-2">
                                {t("sendEmail.labels.birthdayStudents", { count: birthdayPeople.students.length })}
                              </label>
                            </div>
                            <div className="ml-6 space-y-1 max-h-20 sm:max-h-32 overflow-y-auto border rounded p-1 bg-white">
                              {birthdayPeople.students.map((p, idx) => (
                                <div key={idx} className="text-xs text-gray-600 px-1 truncate">
                                  {p.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {birthdayPeople.guardians.length > 0 && (
                          <div>
                            <div className="flex items-center mb-2">
                              <Checkbox
                                checked={includeBirthdayGuardians}
                                onChange={(e) => !readOnlyMode && setIncludeBirthdayGuardians(e.target.checked)}
                                size="small"
                                disabled={readOnlyMode}
                              />
                              <label className="text-sm ml-2">
                                {t("sendEmail.labels.birthdayGuardians", { count: birthdayPeople.guardians.length })}
                              </label>
                            </div>
                            <div className="ml-6 space-y-1 max-h-20 sm:max-h-32 overflow-y-auto border rounded p-1 bg-white">
                              {birthdayPeople.guardians.map((p, idx) => (
                                <div key={idx} className="text-xs text-gray-600 px-1 truncate">
                                  {p.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {birthdayPeople.staff.length > 0 && (
                          <div>
                            <div className="flex items-center mb-2">
                              <Checkbox
                                checked={includeBirthdayStaff}
                                onChange={(e) => !readOnlyMode && setIncludeBirthdayStaff(e.target.checked)}
                                size="small"
                                disabled={readOnlyMode}
                              />
                              <label className="text-sm ml-2">
                                {t("sendEmail.labels.birthdayStaff", { count: birthdayPeople.staff.length })}
                              </label>
                            </div>
                            <div className="ml-6 space-y-1 max-h-20 sm:max-h-32 overflow-y-auto border rounded p-1 bg-white">
                              {birthdayPeople.staff.map((p, idx) => (
                                <div key={idx} className="text-xs text-gray-600 px-1 truncate">
                                  {p.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </FormField>
          </div>
        );
      default:
        return null;
    }
  };

  const showTabs = !readOnlyMode;
  const availableTabs = editMode ? [activeTab] : ["Group", "Individual", "Class", "Today's Birthday"];
  
  // Map tab display names to translation keys
  const tabTranslationMap: Record<string, string> = {
    "Group": "group",
    "Individual": "individual",
    "Class": "class",
    "Today's Birthday": "todaysBirthday"
  };
  
  const getTabTranslationKey = (tab: string): string => {
    return tabTranslationMap[tab] || tab.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  };

  const buttonText = editMode ? t("sendEmail.buttons.update") : t("sendEmail.buttons.submit");

  return (
        <>
        {actions?.includes("ADD") && (
    <Stack gap={4} className="bg-white border border-gray-100 rounded-sm shadow-sm mx-auto py-2 px-2 sm:px-4 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-semibold text-gray-900">
          {readOnlyMode
            ? t("sendEmail.titles.view")
            : editMode
              ? t("sendEmail.titles.edit")
              : t("sendEmail.titles.send")}
        </h1>
        {showTabs && (
          <div className="flex flex-wrap gap-2 sm:space-x-4">
            {availableTabs.map((tab) => (
              <button
                key={tab}
                className={`text-sm font-medium px-3 py-1 rounded ${
                  activeTab === tab
                    ? "text-[#4E99AD] bg-blue-100 border border-[#4E99AD]"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                } transition-colors`}
                onClick={() => {
                  if (editMode) return;
                  if (activeTab !== tab) {
                    setPreviousTab(activeTab);
                    setActiveTab(tab);
                  }
                }}
              >
                {t(`sendEmail.tabs.${getTabTranslationKey(tab)}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-8">
          <div className="w-8 h-8 border-3 border-[#4E99AD] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-slate-600 font-medium">{t("sendEmail.loading.general")}</span>
        </div>
      )}

      {!loading && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 space-y-4">
              <FormField label={t("sendEmail.labels.template")}>
                <select
                  value={emailTemplate}
                  onChange={handleTemplateChange}
                  className="w-full p-2 border border-gray-300 rounded text-sm"
                  disabled={loading || readOnlyMode}
                >
                  <option value="">{t("sendEmail.placeholders.selectTemplate")}</option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.title}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label={t("sendEmail.labels.title")} required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("sendEmail.placeholders.enterTitle")}
                  required
                  disabled={loading || readOnlyMode}
                  className="w-full"
                />
              </FormField>

              <div className="w-full">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("sendEmail.labels.attachment")}
                </label>
                <div className="relative flex flex-col items-center justify-center w-full px-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-[#4E99AD] bg-gray-50">
                  <input
                    type="file"
                    onChange={handleAttachmentChange}
                    disabled={loading || readOnlyMode}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="text-center">
                    <p className="mt-1 text-sm text-gray-800">
                      <span className="font-medium text-[#4E99AD]">{t("sendEmail.attachment.clickToUpload")}</span>{" "}
                      {t("sendEmail.attachment.orDragDrop")}
                    </p>
                    <p className="text-xs text-gray-500">{t("sendEmail.attachment.supported")}</p>
                  </div>
                </div>

                {(attachment || attachmentName) && (
                  <div className="flex items-center justify-between mt-2 p-2 border rounded bg-gray-100">
                    <span className="text-sm text-gray-700 truncate flex-1 min-w-0">
                      {attachment?.name || attachmentName}
                    </span>
                    {!readOnlyMode && (
                      <button
                        type="button"
                        onClick={handleRemove}
                        className="ml-2 text-red-500 hover:text-red-700 whitespace-nowrap"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <FormField label={t("sendEmail.labels.message")} required>
                <PresentationEditor
                  value={message}
                  onChange={setMessage}
                  placeholder={t("sendEmail.placeholders.typeMessage")}
                  height={200}
                  disabled={loading || readOnlyMode}
                />
              </FormField>
            </div>

            <div className="w-full lg:w-96 space-y-2">{renderTabContent()}</div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-gray-200">
            <div className="flex items-center flex-wrap gap-4">
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="sendNow"
                  name="sendOption"
                  value="now"
                  checked={sendOption === "now"}
                  onChange={() => !readOnlyMode && setSendOption("now")}
                  className="mr-1"
                  disabled={readOnlyMode}
                />
                <label htmlFor="sendNow" className="text-sm cursor-pointer">
                  {t("sendEmail.sendOptions.now")}
                </label>

                <input
                  type="radio"
                  id="schedule"
                  name="sendOption"
                  value="schedule"
                  checked={sendOption === "schedule"}
                  onChange={() => !readOnlyMode && setSendOption("schedule")}
                  className="mr-1"
                  disabled={readOnlyMode}
                />
                <label htmlFor="schedule" className="text-sm cursor-pointer">
                  {t("sendEmail.sendOptions.schedule")}
                </label>
              </div>

              {sendOption === "schedule" && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <Input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => !readOnlyMode && setScheduleDate(e.target.value)}
                    className="p-2 border border-gray-300 rounded text-sm w-full sm:w-35"
                    required
                    disabled={readOnlyMode}
                  />
                  <Input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => !readOnlyMode && setScheduleTime(e.target.value)}
                    className="p-2 border border-gray-300 rounded text-sm w-full sm:w-28"
                    required
                    disabled={readOnlyMode}
                  />
                </div>
              )}
            </div>

            {(editMode || !mode) && (
              <Button
                type="submit"
                className="w-full sm:w-auto px-4 py-2 text-sm bg-[#4E99AD] hover:bg-[#4E99AD] cursor-pointer"
                disabled={loading}
              >
                {buttonText}
              </Button>
            )}
          </div>
        </form>
      )}
    </Stack>
        )}
        </>
  );
};

export default SendEmail;