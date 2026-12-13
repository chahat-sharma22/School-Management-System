"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import Stack from "@/components/ui/Stack";
import CommonTable from "@/components/ui/CommonTable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { MdShield } from "react-icons/md";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import { BsX, BsPlus } from "react-icons/bs";
import { FaGraduationCap, FaTrophy, FaUsers } from "react-icons/fa";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import { useTranslation } from "react-i18next";
import { searchExams, createExam, readExamGroup } from "@/lib/api/examination/exam-group";
import { Modal } from "@/components/ui/Modal";
import { trytonApiCall } from "@/lib/utils";
import { TbAd2 } from "react-icons/tb";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSectionIdsForClass, readClassSectionsByIds } from '@/lib/api/academics/classes';
import { FaChalkboardTeacher } from "react-icons/fa";
export default function ExamListPage() {
  const { t } = useTranslation();
  const [isEnterMarksModalOpen, setIsEnterMarksModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<string>("");
const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [isTeacherRemarksModalOpen, setIsTeacherRemarksModalOpen] = useState(false);
const [selectedExamIdForRemarks, setSelectedExamIdForRemarks] = useState<number | null>(null);
  const [filteredSections, setFilteredSections] = useState<any[]>([]);
const [isGenerateRankModalOpen, setIsGenerateRankModalOpen] = useState(false);
const [selectedExamIdForRank, setSelectedExamIdForRank] = useState<number | null>(null);
const[exams, setExams] = useState<any[]>([]);
const [rankList, setRankList] = useState([
  { id: 1, admissionNo: "A001", rollNo: "10A001", class: "10", section: "A", studentName: "John Doe", result: "Pass", percentage: 85.5, rank: 1 },
  { id: 2, admissionNo: "A002", rollNo: "10B002", class: "10", section: "B", studentName: "Jane Smith", result: "Pass", percentage: 78.0, rank: 2 },
]);


  const [teacherRemarksData, setTeacherRemarksData] = useState({
    exam: "",
    examGroup: "",
    remark: "",
  });
  const [remarksList, setRemarksList] = useState([
    { id: 1, name: "John Doe", admissionNumber: "A001", class: "10", section: "A", rollNumber: "10A001", remark: "" },
    { id: 2, name: "Jane Smith", admissionNumber: "A002", class: "10", section: "B", rollNumber: "10B002", remark: "" },
  ]);
  const [sectionLoading, setSectionLoading] = useState(false);
  const searchParams = useSearchParams();
  const groupId = searchParams.get("groupId");

  const [examGroupDetails, setExamGroupDetails] = useState<any>({ name: "-", exam_type: { name: "-" }, description: "-" });
  const [loading, setLoading] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isAddSubjectModalOpen, setIsAddSubjectModalOpen] = useState(false);
  const [isAddMarksModalOpen, setIsAddMarksModalOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [editingExam, setEditingExam] = useState<any | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [isAssignStudentModalOpen, setIsAssignStudentModalOpen] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<any[]>([{ admissionNo: "", studentName: "", fatherName: "", category: "General", gender: "Male" }]);
  const [availableSubjects, setAvailableSubjects] = useState<any[]>([]);
  const [newExamData, setNewExamData] = useState({
    name: "",
    session: "",
    publish: false,
    publish_result: false,
    roll_no_type: "admit_card",
    description: "",
  });
  const [subjects, setSubjects] = useState<any[]>([]);
  const [deletedSubjects, setDeletedSubjects] = useState<number[]>([]);
  const [marksData, setMarksData] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [selectedSection, setSelectedSection] = useState<string>("");
  const [searchedStudents, setSearchedStudents] = useState<any[]>([]);

useEffect(() => {
  if (groupId) {
    loadExamGroupDetails();
    loadExams();
    loadSessions();
    loadSubjects();
    loadClassesAndSections();
  }
}, [groupId]);
  useEffect(() => {
    if (isAddSubjectModalOpen && selectedExamId) {
      loadExamSubjects();
    }
  }, [isAddSubjectModalOpen, selectedExamId]);

 const loadClassesAndSections = async () => {
  setLoading(true);
  try {
    const classesData = await fetchClasses();
    setClasses(classesData || []);
    // No initial section loading; sections will load when a class is selected
    setSelectedClass("");
    setFilteredSections([]);
  } catch (e: any) {
    toast.custom((toastId) => (
      <Toast
        type="error"
        message={t("examination.examGroupOld.createExam.toast.loadClassesFailed")}
        subText={e?.message || ""}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  } finally {
    setLoading(false);
  }
};

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const data = await fetchSubjects();
      setAvailableSubjects(data || []);
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadSubjectsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadSessions = async () => {
    setLoading(true);
    try {
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.academic.year.search_read",
        id: 105,
        params: [
          [],
          0,
          null,
          null,
          ["id", "name", "start_date", "end_date"],
          {}
        ]
      });
      const result = await response;
      if (result.error) throw new Error(result.error.message);
      setSessions(result || []);
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadSessionsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadExamGroupDetails = async () => {
    setLoading(true);
    try {
      const data = await readExamGroup(Number(groupId));
      if (data && data.length > 0) {
        setExamGroupDetails(data[0]);
      }
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadExamGroupDetailsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadExams = async () => {
    setLoading(true);
    try {
      const domain = groupId ? [["exam_group", "=", Number(groupId)]] : [];
      const data = await searchExams(domain, 0, 10, [["id", "desc"]]);
      const mappedExams = data.map((exam: any) => ({
        id: exam.id,
        name: exam.name || "-",
        session: sessions.find((s) => s.id === exam.session)?.name || exam.session.toString() || "-",
        subjectsIncluded: exam.subjectsIncluded || "-",
        publish: exam.publish || false,
        publish_result: exam.publish_result || false,
        roll_no_type: exam.roll_no_type || "-",
        description: exam.description || "-",
      }));
      setExams(mappedExams);
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadExamsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadExamSubjects = async () => {
    if (!selectedExamId) return;
    setLoading(true);
    try {
      const fields = ["id", "subject.name", "date", "start_time", "duration", "credit_hours", "room_no", "marks_max", "marks_min"];
      const response = await trytonApiCall({
  jsonrpc: "2.0",
  method: "model.school.exam.subject.search_read",
  id: 106,
  params: [
    [
      ["exam", "=", selectedExamId],
      ["exam_group", "=", Number(groupId)]
    ],
    0,
    null,
    [["date", "asc"]],
    fields,
    {}
  ]
});
      if (response.error) throw new Error(response.error.message);
     const fetched = response.map((sub: any) => ({
  id: sub.id,
  name: sub["subject."]?.id || "", // Store the subject ID as the name field for consistency with the dropdown
  date: `${sub.date.year}-${String(sub.date.month).padStart(2, '0')}-${String(sub.date.day).padStart(2, '0')}`,
  startTime: `${String(sub.start_time.hour).padStart(2, '0')}:${String(sub.start_time.minute).padStart(2, '0')}`,
  duration: sub.duration.toString(),
  creditHours: sub.credit_hours.toString(),
  roomNo: sub.room_no || "",
  maxMarks: sub.marks_max.toString(),
  minMarks: sub.marks_min.toString(),
}));
      setSubjects(fetched);
      if (fetched.length === 0) {
        addSubjectRow();
      }
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadExamSubjectsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadExamDetails = async (examId: number) => {
    setLoading(true);
    try {
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.read",
        id: 1,
        params: [
          [examId],
          ["id", "name", "session", "exam_group", "publish", "publish_result", "roll_no_type", "description"],
          {}
        ]
      });
      if (response.error) throw new Error(response.error.message);
      if (response && response.length > 0) {
        const exam = response[0];
        return {
          id: exam.id,
          name: exam.name || "",
          session: exam.session?.toString() || "",
          publish: exam.publish || false,
          publish_result: exam.publish_result || false,
          roll_no_type: exam.roll_no_type || "admit_card",
          description: exam.description || "",
        };
      }
      throw new Error("Exam not found");
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadExamDetailsFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (item: any) => {
    setDeleteId(item.id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    setLoading(true);
    try {
      const response = await trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.delete",
        id: 111,
        params: [[deleteId], {}]
      });
      if (response && response.error) throw new Error(response.error.message);
      if (response === null) {
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.examGroupOld.createExam.toast.deleteSuccess")}
            subText={exams.find((e) => e.id === deleteId)?.name || ""}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
        loadExams();
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.deleteFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setDeleteId(null);
    }
  };

  const handleNewExam = () => {
    setEditingExam(null);
    setNewExamData({
      name: "",
      session: "",
      publish: false,
      publish_result: false,
      roll_no_type: "admit_card",
      description: "",
    });
    setIsExamModalOpen(true);
  };

  const handleEdit = async (row: any) => {
    const examData = await loadExamDetails(row.id);
    if (examData) {
      setEditingExam(examData);
      setNewExamData({
        name: examData.name,
        session: examData.session,
        publish: examData.publish,
        publish_result: examData.publish_result,
        roll_no_type: examData.roll_no_type,
        description: examData.description,
      });
      setIsExamModalOpen(true);
    }
  };

  const handleLinkExams = () => {
    toast.custom((toastId) => (
      <Toast
        type="info"
        message={t("examination.examGroupOld.createExam.toast.linkExamsComingSoon")}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  };

  const handleView = (row: any) => {
    toast.custom((toastId) => (
      <Toast
        type="info"
        message={t("examination.examGroupOld.createExam.toast.view", { name: row.name })}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  };

  const handleDownload = (row: any) => {
    toast.custom((toastId) => (
      <Toast
        type="info"
        message={t("examination.examGroupOld.createExam.toast.download", { name: row.name })}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  };
const handleClassChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
  const classId = e.target.value;
  setSelectedClass(classId);
  setSelectedSection("");
  setSearchedStudents([]);
  if (classId) {
    setSectionLoading(true);
    try {
      if (isNaN(Number(classId))) {
        throw new Error('Invalid class ID');
      }
      console.log(`Fetching sections for class ID: ${classId}`);
      const idsRes = await fetchSectionIdsForClass(Number(classId));
      console.log('Section IDs response:', idsRes);
      const ids = Array.isArray(idsRes) ? idsRes : idsRes && Array.isArray(idsRes.result) ? idsRes.result : [];
      if (ids.length > 0) {
        const detailsRes = await readClassSectionsByIds(ids);
        console.log('Section details response:', detailsRes);
        const details = Array.isArray(detailsRes) ? detailsRes : detailsRes && Array.isArray(detailsRes.result) ? detailsRes.result : [];
        const uniqueSections = Array.from(
          new Map(
            details.map((cs: any) => [
              cs.section,
              { id: cs.section, name: cs["section."]?.name || cs.section || "" }
            ])
          ).values()
        ) as any[];
        setFilteredSections(uniqueSections);
      } else {
        setFilteredSections([]);
        console.log('No sections found for class ID:', classId);
      }
    } catch (e: any) {
      console.error('Error fetching sections:', e);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.loadSectionsFailed")}
          subText={e?.message || "Check the console for details"}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setFilteredSections([]);
    } finally {
      setSectionLoading(false);
    }
  } else {
    setFilteredSections([]);
  }
};
  const handleComment = (row: any) => {
    toast.custom((toastId) => (
      <Toast
        type="info"
        message={t("examination.examGroupOld.createExam.toast.comment", { name: row.name })}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  };

  const handleClose = (row: any) => {
    toast.custom((toastId) => (
      <Toast
        type="info"
        message={t("examination.examGroupOld.createExam.toast.close", { name: row.name })}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  };

  const handleSaveExam = async () => {
    setLoading(true);
    try {
      if (editingExam) {
        const updateData = {
          name: newExamData.name,
          session: Number(newExamData.session),
          exam_group: Number(groupId) || 1,
          publish: newExamData.publish,
          publish_result: newExamData.publish_result,
          roll_no_type: newExamData.roll_no_type as "admit_card" | "profile",
          description: newExamData.description,
        };
        await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.exam.write",
          id: 110,
          params: [[editingExam.id], updateData, {}]
        });
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.examGroupOld.createExam.toast.updateSuccess")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      } else {
        await createExam({
          name: newExamData.name,
          session: Number(newExamData.session),
          exam_group: Number(groupId) || 1,
          publish: newExamData.publish,
          publish_result: newExamData.publish_result,
          roll_no_type: newExamData.roll_no_type as "admit_card" | "profile",
          description: newExamData.description,
        });
        toast.custom((toastId) => (
          <Toast
            type="success"
            message={t("examination.examGroupOld.createExam.toast.createSuccess")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
      setIsExamModalOpen(false);
      setNewExamData({
        name: "",
        session: "",
        publish: false,
        publish_result: false,
        roll_no_type: "admit_card",
        description: "",
      });
      setEditingExam(null);
      loadExams();
    } catch (e: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={editingExam ? t("examination.examGroupOld.createExam.toast.updateFailed") : t("examination.examGroupOld.createExam.toast.createFailed")}
          subText={e?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubject = (examId: number) => {
    setSelectedExamId(examId);
    setSubjects([]);
    setDeletedSubjects([]);
    setIsAddSubjectModalOpen(true);
  };

  const handleAddMarks = (examId: number) => {
    setSelectedExamId(examId);
    setMarksData([{ subject: "", date: "04/01/2025", startTime: "12:00", duration: "1", roomNo: "12", maxMarks: "100.00", minMarks: "35.00" }]);
    setIsAddMarksModalOpen(true);
  };

  const handleSaveSubject = async () => {
    if (!selectedExamId || !groupId) return;
    setLoading(true);
    try {
      if (deletedSubjects.length > 0) {
        const delResponse = await trytonApiCall({
          jsonrpc: "2.0",
          method: "model.school.exam.subject.delete",
          id: 113,
          params: [deletedSubjects, {}]
        });
if (delResponse && delResponse.error) throw new Error(delResponse.error.message);      }
      const promises = [];
      for (const subject of subjects) {
        const data = {
          exam: selectedExamId,
          exam_group: Number(groupId),
          subject: parseInt(subject.name), // Use the ID as the subject
          date: subject.date || "2025-08-21",
          start_time: subject.startTime ? `${subject.startTime}:00` : "12:00:00",
          duration: parseInt(subject.duration) || 1,
          credit_hours: parseFloat(subject.creditHours) || 0.0,
          room_no: subject.roomNo || "",
          marks_max: parseFloat(subject.maxMarks) || 100.0,
          marks_min: parseFloat(subject.minMarks) || 35.0,
        };
        if (subject.id) {
          promises.push(
            trytonApiCall({
              jsonrpc: "2.0",
              method: "model.school.exam.subject.write",
              id: 108,
              params: [[subject.id], data, {}]
            })
          );
        } else {
          promises.push(
            trytonApiCall({
              jsonrpc: "2.0",
              method: "model.school.exam.subject.create",
              id: 109,
              params: [[data], {}]
            })
          );
        }
      }
      await Promise.all(promises);
      toast.custom((toastId) => (
        <Toast
          type="success"
          message={t("examination.examGroupOld.createExam.toast.subjectsSaved")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      setIsAddSubjectModalOpen(false);
      setDeletedSubjects([]);
      loadExams();
    } catch (e: any) {
      
    } finally {
      setLoading(false);
    }
  }

  const handleSaveMarks = async () => {
  if (!selectedExamId || !selectedSubjectId || searchedStudents.length === 0) return;
  setLoading(true);
  try {
    const marksToSave = searchedStudents
      .filter((student) => student.enterMarks !== undefined && student.enterMarks !== "")
      .map((student) => ({
        exam_subject: selectedSubjectId,
        admission_no: student.admissionNo,
        roll_number: student.rollNumber,
        student: student.id || searchedStudents.findIndex((s) => s.admissionNo === student.admissionNo) + 1, // Placeholder, replace with actual student ID
        class_: Number(selectedClass),
        section: Number(selectedSection),
        session: Number(selectedSession),
        attendance: student.attendance || false,
        marks: parseFloat(student.enterMarks),
        note: student.note || "",
      }));
    const promises = marksToSave.map((mark) =>
      trytonApiCall({
        jsonrpc: "2.0",
        method: "model.school.exam.marks.create",
        id: 112,
        params: [[mark], {}],
      })
    );
    await Promise.all(promises);
    toast.custom((toastId) => (
      <Toast
        type="success"
        message={t("examination.examGroupOld.createExam.toast.marksSaved")}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
    setIsEnterMarksModalOpen(false);
    setSelectedStudents([]);
    setSelectedClass("");
    setSelectedSection("");
    setSelectedSession("");
    setSearchedStudents([]);
  } catch (e: any) {
    toast.custom((toastId) => (
      <Toast
        type="error"
        message={t("examination.examGroupOld.createExam.toast.saveMarksFailed")}
        subText={e?.message || ""}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  } finally {
    setLoading(false);
  }
};

  const addSubjectRow = () => {
    setSubjects([...subjects, { name: "", date: "", startTime: "12:00", duration: "1", creditHours: "0.0", roomNo: "", maxMarks: "100.00", minMarks: "35.00" }]);
  };

  const addMarksRow = () => {
    setMarksData([...marksData, { subject: "", date: "04/01/2025", startTime: "12:00", duration: "1", roomNo: "12", maxMarks: "100.00", minMarks: "35.00" }]);
  };

  const updateSubject = (index: number, field: string, value: string) => {
    const newSubjects = [...subjects];
    const selectedSubject = availableSubjects.find((subj) => subj.id === parseInt(value));
    if (field === "name") {
      newSubjects[index][field] = value; // Store the ID
      newSubjects[index]["displayName"] = selectedSubject ? selectedSubject.name : ""; // Store name for display if needed
    } else {
      newSubjects[index][field] = value;
    }
    setSubjects(newSubjects);
  };

  const removeSubjectRow = (index: number) => {
    const row = subjects[index];
    if (row.id) {
      setDeletedSubjects((prev) => [...prev, row.id]);
    }
    const newSubjects = subjects.filter((_, i) => i !== index);
    setSubjects(newSubjects);
  };

  const updateMarks = (index: number, field: string, value: string) => {
    const newMarks = [...marksData];
    newMarks[index][field] = value;
    setMarksData(newMarks);
  };

  

  const removeMarksRow = (index: number) => {
    const newMarks = marksData.filter((_, i) => i !== index);
    setMarksData(newMarks);
  };

const handleSearchStudents = async () => {
  if (!selectedClass || !selectedSection) {
    toast.custom((toastId) => (
      <Toast
        type="error"
        message={t("examination.examGroupOld.createExam.toast.selectClassAndSection")}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
    return;
  }
  setLoading(true);
  try {
    // Dummy data based on Class and Section filters
    const dummyStudents = [
      { admissionNo: "ADM1001", rollNumber: "10A001", studentName: "John Doe", fatherName: "Robert Doe", category: "General", gender: "Male" },
      { admissionNo: "ADM1002", rollNumber: "10A002", studentName: "Jane Smith", fatherName: "Michael Smith", category: "OBC", gender: "Female" },
      { admissionNo: "ADM1003", rollNumber: "10A003", studentName: "Arjun Patel", fatherName: "Vikram Patel", category: "SC", gender: "Male" },
      { admissionNo: "ADM1004", rollNumber: "10A004", studentName: "Priya Sharma", fatherName: "Rajesh Sharma", category: "General", gender: "Female" },
      { admissionNo: "ADM1005", rollNumber: "10A005", studentName: "Amit Kumar", fatherName: "Suresh Kumar", category: "OBC", gender: "Male" },
    ];
    setSearchedStudents(dummyStudents);
  } catch (e: any) {
    toast.custom((toastId) => (
      <Toast
        type="error"
        message={t("examination.examGroupOld.createExam.toast.searchStudentsFailed")}
        subText={e?.message || ""}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
  } finally {
    setLoading(false);
  }
};
  const handleAssignStudents = async () => {
    if (searchedStudents.length === 0) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.examGroupOld.createExam.toast.searchStudentsFirst")}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      return;
    }
    // Placeholder for API call to assign students
    toast.custom((toastId) => (
      <Toast
        type="success"
        message={t("examination.examGroupOld.createExam.toast.studentsAssigned")}
        onClose={() => toast.dismiss(toastId.id)}
      />
    ));
    setIsAssignStudentModalOpen(false);
    setSelectedClass("");
    setSelectedSection("");
    setSearchedStudents([]);
  };

  const columns = [
  { header: t("examination.examGroupOld.createExam.table.name"), accessor: "name" },
  { header: t("examination.examGroupOld.createExam.table.session"), accessor: "session" },
  { header: t("examination.examGroupOld.createExam.table.subjects"), accessor: "subjectsIncluded" },
  {
    header: t("examination.examGroupOld.createExam.table.publishExam"),
    accessor: "publish",
    cell: (value: unknown) =>
      value ? (
        <span className="text-green-600">✔</span>
      ) : (
        <span className="text-red-600">✖</span>
      ),
  },
  {
    header: t("examination.examGroupOld.createExam.table.publishResult"),
    accessor: "publish_result",
    cell: (value: unknown) =>
      value ? (
        <span className="text-green-600">✔</span>
      ) : (
        <span className="text-red-600">✖</span>
      ),
  },
  { header: t("examination.examGroupOld.createExam.table.description"), accessor: "description" },
  {
    header: t("examination.examGroupOld.createExam.table.rollNoType"),
    accessor: "roll_no_type",
    cell: (value: unknown) => (value ? String(value) : "-"),
  },
  {
    header: t("examination.examGroupOld.createExam.table.action"),
    accessor: "action",
    cell: (_: unknown, row: any) => (
      <div className="flex items-center gap-2">
        <button title={t("examination.examGroupOld.createExam.table.edit")} onClick={() => handleEdit(row)} className="cursor-pointer">
          <RiEdit2Fill size={16} className="text-gray-400 hover:text-lime-600" />
        </button>
        <button title={t("examination.examGroupOld.createExam.table.delete")} onClick={() => handleDelete(row)} className="cursor-pointer">
          <RiDeleteBin5Fill size={16} className="text-gray-400 hover:text-red-700" />
        </button>
        <button title={t("examination.examGroupOld.createExam.table.addSubject")} onClick={() => handleAddSubject(row.id)} className="cursor-pointer">
          <TbAd2 size={16} className="text-gray-400 hover:text-green-600" />
        </button>
        <button title={t("examination.examGroupOld.createExam.table.addExamMarks")} onClick={() => handleAddMarks(row.id)} className="cursor-pointer">
          <FaGraduationCap size={16} className="text-gray-400 hover:text-purple-600" />
        </button>
        <button
          title={t("examination.examGroupOld.createExam.table.assignStudents")}
          onClick={() => {
            setSelectedExamId(row.id);
            setSelectedClass("");
            setSelectedSection("");
            setSearchedStudents([]);
            setIsAssignStudentModalOpen(true);
          }}
          className="cursor-pointer"
        >
          <FaUsers size={16} className="text-gray-400 hover:text-[#4E99AD]" />
        </button>
        <button
          title={t("examination.examGroupOld.createExam.table.teacherRemarks")}
          onClick={() => {
            setSelectedExamIdForRemarks(row.id);
            setTeacherRemarksData({
              exam: exams.find((e) => e.id === row.id)?.name || "Exam 1",
              examGroup: exams.find((e) => e.id === row.id)?.group || "Group A",
              remark: "",
            });
            setRemarksList([
              { id: 1, name: "John Doe", admissionNumber: "A001", class: "10", section: "A", rollNumber: "10A001", remark: "" },
              { id: 2, name: "Jane Smith", admissionNumber: "A002", class: "10", section: "B", rollNumber: "10B002", remark: "" },
            ]);
            setIsTeacherRemarksModalOpen(true);
          }}
          className="cursor-pointer"
        >
          <FaChalkboardTeacher size={16} className="text-gray-400 hover:text-orange-600" />
        </button>
        <button
          title={t("examination.examGroupOld.createExam.table.generateRank")}
          onClick={() => {
            setSelectedExamIdForRank(row.id);
            setRankList([
              { id: 1, admissionNo: "A001", rollNo: "10A001", class: "10", section: "A", studentName: "John Doe", result: "Pass", percentage: 85.5, rank: 1 },
              { id: 2, admissionNo: "A002", rollNo: "10B002", class: "10", section: "B", studentName: "Jane Smith", result: "Pass", percentage: 78.0, rank: 2 },
            ]);
            setIsGenerateRankModalOpen(true);
          }}
          className="cursor-pointer"
        >
          <FaTrophy size={16} className="text-gray-400 hover:text-yellow-600" />
        </button>
      </div>
    ),
  },
];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdShield size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t("examination.examGroupOld.createExam.title")}</h2>
            </div>
          </div>
          <div className="flex space-x-2">
            <button onClick={handleNewExam} className="bg-gray-600 text-white px-4 py-2 rounded-md">
              {t("examination.examGroupOld.createExam.newExam")}
            </button>
            <button onClick={handleLinkExams} className="bg-gray-600 text-white px-4 py-2 rounded-md">
              {t("examination.examGroupOld.createExam.linkExams")}
            </button>
          </div>
        </div>
        <div className="px-4 pb-4 text-sm text-gray-600 flex space-x-4">
          <span>
            <strong>{t("examination.examGroupOld.createExam.examGroup")}:</strong> {examGroupDetails.name}
          </span>
          <span>
            <strong>{t("examination.examGroupOld.createExam.examType")}:</strong> {examGroupDetails["exam_type."]?.name || "-"}
          </span>
          <span>
            <strong>{t("examination.examGroupOld.createExam.description")}:</strong> {examGroupDetails.description || "-"}
          </span>
        </div>
        <div className="p-4">
          <CommonTable columns={columns} data={exams} loading={loading} />
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.examGroupOld.createExam.confirm.deleteTitle")}
        message={t("examination.examGroupOld.createExam.confirm.deleteMessage")}
        confirmLabel={t("examination.examGroupOld.createExam.confirm.confirmLabel")}
        cancelLabel={t("examination.examGroupOld.createExam.confirm.cancelLabel")}
        type="delete"
      />

      <Modal
        isOpen={isExamModalOpen}
        onClose={() => {
          setIsExamModalOpen(false);
          setEditingExam(null);
          setNewExamData({
            name: "",
            session: "",
            publish: false,
            publish_result: false,
            roll_no_type: "admit_card",
            description: "",
          });
        }}
        title={editingExam ? t("examination.examGroupOld.createExam.form.editExam") : t("examination.examGroupOld.createExam.form.newExam")}
        size="lg"
      >
        <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg">
          <div>
            <label className="block text-sm font-semibold text-gray-700">
              {t("examination.examGroupOld.createExam.form.exam")} <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={newExamData.name}
              onChange={(e) => setNewExamData({ ...newExamData, name: e.target.value })}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700">
              {t("examination.examGroupOld.createExam.form.session")} <span className="text-red-600">*</span>
            </label>
            <select
              value={newExamData.session}
              onChange={(e) => setNewExamData({ ...newExamData, session: e.target.value })}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            >
              <option value="">{t("examination.examGroupOld.createExam.form.selectSession")}</option>
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex space-x-6">
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={newExamData.publish}
                onChange={(e) => setNewExamData({ ...newExamData, publish: e.target.checked })}
                className="h-4 w-4 text-[#4E99AD] border-gray-300 rounded focus:ring-2 focus:ring-[#4E99AD]"
              />
              <label className="ml-2 text-sm text-gray-700">{t("examination.examGroupOld.createExam.form.publish")}</label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={newExamData.publish_result}
                onChange={(e) => setNewExamData({ ...newExamData, publish_result: e.target.checked })}
                className="h-4 w-4 text-[#4E99AD] border-gray-300 rounded focus:ring-2 focus:ring-[#4E99AD]"
              />
              <label className="ml-2 text-sm text-gray-700">{t("examination.examGroupOld.createExam.form.publishResult")}</label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.form.rollNoType")}</label>
            <div className="mt-2 space-x-6">
              <label className="inline-flex items-center">
                <input
                  type="radio"
                  value="admit_card"
                  checked={newExamData.roll_no_type === "admit_card"}
                  onChange={(e) => setNewExamData({ ...newExamData, roll_no_type: e.target.value })}
                  className="h-4 w-4 text-[#4E99AD] border-gray-300 focus:ring-2 focus:ring-[#4E99AD]"
                />
                <span className="ml-2 text-sm text-gray-700">{t("examination.examGroupOld.createExam.form.admitCardRollNo")}</span>
              </label>
              <label className="inline-flex items-center">
                <input
                  type="radio"
                  value="profile"
                  checked={newExamData.roll_no_type === "profile"}
                  onChange={(e) => setNewExamData({ ...newExamData, roll_no_type: e.target.value })}
                  className="h-4 w-4 text-[#4E99AD] border-gray-300 focus:ring-2 focus:ring-[#4E99AD]"
                />
                <span className="ml-2 text-sm text-gray-700">{t("examination.examGroupOld.createExam.form.profileRollNo")}</span>
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.form.description")}</label>
            <textarea
              value={newExamData.description}
              onChange={(e) => setNewExamData({ ...newExamData, description: e.target.value })}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSaveExam}
              className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {editingExam ? t("examination.examGroupOld.createExam.form.buttons.update") : t("examination.examGroupOld.createExam.form.buttons.save")}
            </button>
          </div>
        </div>
      </Modal>

        <Modal
    isOpen={isAddSubjectModalOpen}
    onClose={() => {
      setIsAddSubjectModalOpen(false);
      setSubjects([]);
      setDeletedSubjects([]);
    }}
    title={t("examination.examGroupOld.createExam.modals.examSubject.title")}
    size="full"
  >
    <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg">
      <div>
        <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.exam")}</label>
        <input
          type="text"
          value={exams.find((e) => e.id === selectedExamId)?.name || ""}
          readOnly
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.examGroup")}</label>
        <input
          type="text"
          value={examGroupDetails.name || "General Exam (Pass / Fail)"}
          readOnly
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
        />
      </div>
      {subjects.map((subject, index) => (
        <div key={index} className="grid grid-cols-10 gap-2 items-center border-b pb-2">
          <div className="col-span-2">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.subject")}*</label>
            <select
              value={subject.name || ""}
              onChange={(e) => updateSubject(index, "name", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            >
              <option value="">{t("examination.examGroupOld.createExam.modals.examSubject.selectSubject")}</option>
              {availableSubjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {`${subj.name} (${subj.code})`}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.date")}*</label>
            <input
              type="date"
              value={subject.date || ""}
              onChange={(e) => updateSubject(index, "date", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.startTime")}*</label>
            <input
              type="time"
              value={subject.startTime || ""}
              onChange={(e) => updateSubject(index, "startTime", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.duration")}*</label>
            <input
              type="number"
              value={subject.duration || ""}
              onChange={(e) => updateSubject(index, "duration", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.creditHours")}*</label>
            <input
              type="number"
              step="0.1"
              value={subject.creditHours || ""}
              onChange={(e) => updateSubject(index, "creditHours", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.roomNo")}*</label>
            <input
              type="text"
              value={subject.roomNo || ""}
              onChange={(e) => updateSubject(index, "roomNo", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.marksMax")}*</label>
            <input
              type="number"
              step="0.01"
              value={subject.maxMarks || ""}
              onChange={(e) => updateSubject(index, "maxMarks", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.examSubject.marksMin")}*</label>
            <input
              type="number"
              step="0.01"
              value={subject.minMarks || ""}
              onChange={(e) => updateSubject(index, "minMarks", e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
              required
            />
          </div>
          <div className="col-span-1 flex items-center justify-center mt-6">
            <button
              onClick={() => removeSubjectRow(index)}
              className="text-red-600 hover:text-red-800"
            >
              <BsX size={20} />
            </button>
          </div>
        </div>
      ))}
      <div className="flex justify-between">
        <button
          onClick={addSubjectRow}
          className="px-4 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700"
        >
          {t("examination.examGroupOld.createExam.modals.examSubject.addExamSubject")}
        </button>
        <button
          onClick={handleSaveSubject}
          className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80"
          disabled={loading}
        >
          {t("examination.examGroupOld.createExam.modals.examSubject.save")}
        </button>
      </div>
    </div>
  </Modal>

      <Modal
  isOpen={isAddMarksModalOpen}
  onClose={() => {
    setIsAddMarksModalOpen(false);
    setMarksData([]);
    setSelectedStudents([]);
    setSelectedClass("");
    setSelectedSection("");
  }}
  title={t("examination.examGroupOld.createExam.modals.addExamMarks.title")}
  size="full"
>
  <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg">
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.addExamMarks.exam")}</label>
      <input
        type="text"
        value={exams.find((e) => e.id === selectedExamId)?.name || ""}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.addExamMarks.examGroup")}</label>
      <input
        type="text"
        value={examGroupDetails.name || "General Exam (Pass / Fail)"}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    {subjects.length > 0 ? (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.addExamMarks.table.subject")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.addExamMarks.table.date")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.addExamMarks.table.startTime")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.addExamMarks.table.duration")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.addExamMarks.table.action")}</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subjects.map((subject) => (
              <tr key={subject.id}>
                <td className="px-4 py-2 whitespace-nowrap">
                  {availableSubjects.find((s) => s.id === parseInt(subject.name))?.name || "-"}
                </td>
                <td className="px-4 py-2 whitespace-nowrap">{subject.date}</td>
                <td className="px-4 py-2 whitespace-nowrap">{subject.startTime}</td>
                <td className="px-4 py-2 whitespace-nowrap">{subject.duration}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <button
                    onClick={() => {
                      setSelectedSubjectId(subject.id);
                      setIsEnterMarksModalOpen(true);
                    }}
                    className="px-2 py-1 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    {t("examination.examGroupOld.createExam.modals.addExamMarks.enterMarks")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="text-gray-500">{t("examination.examGroupOld.createExam.modals.addExamMarks.noSubjects")}</p>
    )}
    <div className="flex justify-end">
      <button
        onClick={() => setIsAddMarksModalOpen(false)}
        className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
      >
        {t("examination.examGroupOld.createExam.modals.addExamMarks.close")}
      </button>
    </div>
  </div>
</Modal>

<Modal
  isOpen={isEnterMarksModalOpen}
  onClose={() => {
    setIsEnterMarksModalOpen(false);
    setSelectedStudents([]);
    setSelectedClass("");
    setSelectedSection("");
    setSelectedSession("");
  }}
  title={t("examination.examGroupOld.createExam.modals.enterExamMarks.title")}
  size="full"
>
  <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg overflow-y-auto max-h-[80vh]">
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.enterExamMarks.subject")}</label>
      <input
        type="text"
        value={availableSubjects.find((s) => s.id === parseInt(subjects.find((s) => s.id === selectedSubjectId)?.name || ""))?.name || ""}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    <div className="flex flex-col md:flex-row space-x-0 md:space-x-4 space-y-4 md:space-y-0">
      <div className="flex-1">
        <label className="block text-sm font-semibold text-gray-700">
          {t("examination.examGroupOld.createExam.modals.enterExamMarks.session")} <span className="text-red-600">*</span>
        </label>
        <select
          value={selectedSession}
          onChange={(e) => setSelectedSession(e.target.value)}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
          required
          disabled={loading}
        >
          <option value="">{t("examination.examGroupOld.createExam.modals.enterExamMarks.selectSession")}</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1">
        <label className="block text-sm font-semibold text-gray-700">
          {t("examination.examGroupOld.createExam.modals.enterExamMarks.class")} <span className="text-red-600">*</span>
        </label>
        <select
          value={selectedClass}
          onChange={handleClassChange}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
          required
          disabled={loading}
        >
          <option value="">{t("examination.examGroupOld.createExam.modals.enterExamMarks.selectClass")}</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1">
        <label className="block text-sm font-semibold text-gray-700">
          {t("examination.examGroupOld.createExam.modals.enterExamMarks.section")} <span className="text-red-600">*</span>
        </label>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
          required
          disabled={!selectedClass || sectionLoading || loading}
        >
          <option value="">{t("examination.examGroupOld.createExam.modals.enterExamMarks.selectSection")}</option>
          {filteredSections.map((sec) => (
            <option key={sec.id} value={sec.id}>
              {sec.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end">
        <button
          onClick={handleSearchStudents}
          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          disabled={!selectedClass || !selectedSection || !selectedSession || sectionLoading || loading}
        >
          {t("examination.examGroupOld.createExam.modals.enterExamMarks.search")}
        </button>
      </div>
    </div>
    {searchedStudents.length > 0 && (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <input type="checkbox" />
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.admissionNo")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.rollNumber")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.studentName")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.enterMarks")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.attendance")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.enterExamMarks.table.note")}</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {searchedStudents.map((student) => (
              <tr key={student.admissionNo}>
                <td className="px-4 py-2 whitespace-nowrap">
                  <input type="checkbox" />
                </td>
                <td className="px-4 py-2 whitespace-nowrap">{student.admissionNo}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.rollNumber}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.studentName}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <input
                    type="number"
                    step="0.01"
                    value={student.enterMarks || ""}
                    onChange={(e) => {
                      const updatedStudents = searchedStudents.map((s) =>
                        s.admissionNo === student.admissionNo ? { ...s, enterMarks: e.target.value } : s
                      );
                      setSearchedStudents(updatedStudents);
                    }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
                  />
                </td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={student.attendance || false}
                    onChange={(e) => {
                      const updatedStudents = searchedStudents.map((s) =>
                        s.admissionNo === student.admissionNo ? { ...s, attendance: e.target.checked } : s
                      );
                      setSearchedStudents(updatedStudents);
                    }}
                    className="h-4 w-4 text-[#4E99AD] border-gray-300 rounded focus:ring-2 focus:ring-[#4E99AD]"
                  />
                </td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <input
                    type="text"
                    value={student.note || ""}
                    onChange={(e) => {
                      const updatedStudents = searchedStudents.map((s) =>
                        s.admissionNo === student.admissionNo ? { ...s, note: e.target.value } : s
                      );
                      setSearchedStudents(updatedStudents);
                    }}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    <div className="flex justify-end">
      <button
        onClick={handleSaveMarks}
        className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        disabled={loading || searchedStudents.length === 0}
      >
        {t("examination.examGroupOld.createExam.modals.enterExamMarks.save")}
      </button>
    </div>
  </div>
</Modal>

   <Modal
  isOpen={isAssignStudentModalOpen}
  onClose={() => {
    setIsAssignStudentModalOpen(false);
    setSelectedClass("");
    setSelectedSection("");
    setSearchedStudents([]);
  }}
  title={t("examination.examGroupOld.createExam.modals.assignExamStudents.title")}
  size="full"
>
  <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg overflow-y-auto max-h-[80vh]">
    <div className="flex flex-col md:flex-row space-x-0 md:space-x-4 space-y-4 md:space-y-0">
      <div className="flex-1">
        <label className="block text-sm font-semibold text-gray-700">
          {t("examination.examGroupOld.createExam.modals.assignExamStudents.class")} <span className="text-red-600">*</span>
        </label>
        <select
          value={selectedClass}
          onChange={handleClassChange}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
          required
          disabled={loading}
        >
          <option value="">{t("examination.examGroupOld.createExam.modals.assignExamStudents.selectClass")}</option>
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1">
        <label className="block text-sm font-semibold text-gray-700">
          {t("examination.examGroupOld.createExam.modals.assignExamStudents.section")} <span className="text-red-600">*</span>
        </label>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD]"
          required
          disabled={!selectedClass || sectionLoading || loading}
        >
          <option value="">{t("examination.examGroupOld.createExam.modals.assignExamStudents.selectSection")}</option>
          {filteredSections.map((sec) => (
            <option key={sec.id} value={sec.id}>
              {sec.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end">
        <button
          onClick={handleSearchStudents}
          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          disabled={!selectedClass || !selectedSection || sectionLoading || loading}
        >
          {t("examination.examGroupOld.createExam.modals.assignExamStudents.search")}
        </button>
      </div>
    </div>
    {searchedStudents.length > 0 && (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <input type="checkbox" />
              </th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.admissionNo")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.rollNumber")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.studentName")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.fatherName")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.category")}</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.assignExamStudents.table.gender")}</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {searchedStudents.map((student, index) => (
              <tr key={index}>
                <td className="px-4 py-2 whitespace-nowrap">
                  <input type="checkbox" />
                </td>
                <td className="px-4 py-2 whitespace-nowrap">{student.admissionNo}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.rollNumber}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.studentName}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.fatherName}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.category}</td>
                <td className="px-4 py-2 whitespace-nowrap">{student.gender}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
    <div className="flex justify-end">
      <button
        onClick={handleAssignStudents}
        className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        disabled={loading || searchedStudents.length === 0}
      >
        {t("examination.examGroupOld.createExam.modals.assignExamStudents.save")}
      </button>
    </div>
  </div>
</Modal>
<Modal
  isOpen={isTeacherRemarksModalOpen}
  onClose={() => {
    setIsTeacherRemarksModalOpen(false);
    setSelectedExamIdForRemarks(null);
    setTeacherRemarksData({ exam: "", examGroup: "", remark: "" });
    setRemarksList([]);
  }}
  title={t("examination.examGroupOld.createExam.modals.teacherRemarks.title")}
  size="full"
>
  <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg overflow-y-auto max-h-[80vh]">
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.teacherRemarks.exam")}</label>
      <input
        type="text"
        value={teacherRemarksData.exam}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.teacherRemarks.examGroup")}</label>
      <input
        type="text"
        value={teacherRemarksData.examGroup}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.name")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.admissionNumber")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.class")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.section")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.rollNumber")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.teacherRemarks.table.remark")}</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {remarksList.map((item) => (
            <tr key={item.id}>
              <td className="px-4 py-2 whitespace-nowrap">{item.name}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.admissionNumber}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.class}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.section}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.rollNumber}</td>
              <td className="px-4 py-2 whitespace-nowrap">
                <input
                  type="text"
                  value={item.remark}
                  onChange={(e) => {
                    const updatedList = remarksList.map((r) =>
                      r.id === item.id ? { ...r, remark: e.target.value } : r
                    );
                    setRemarksList(updatedList);
                  }}
                  className="w-full px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4E99AD]"
                  placeholder={t("examination.examGroupOld.createExam.modals.teacherRemarks.enterRemark")}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="flex justify-end">
      <button
        onClick={() => {
          const remarksDataToSave = remarksList.map((item) => ({
            exam: teacherRemarksData.exam,
            exam_group: teacherRemarksData.examGroup,
            name: item.name,
            admission_number: item.admissionNumber,
            class: item.class,
            section: item.section,
            roll_number: item.rollNumber,
            remark: item.remark,
            exam_id: selectedExamIdForRemarks,
            timestamp: "2025-08-21 18:22", // Current date and time
          }));
          console.log("Remarks data to be sent to backend:", remarksDataToSave);
          toast.custom((toastId) => (
            <Toast
              type="success"
              message={t("examination.examGroupOld.createExam.toast.remarksSaved")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
          setIsTeacherRemarksModalOpen(false);
          setSelectedExamIdForRemarks(null);
          setTeacherRemarksData({ exam: "", examGroup: "", remark: "" });
          setRemarksList([]);
        }}
        className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2"
      >
        {t("examination.examGroupOld.createExam.modals.teacherRemarks.save")}
      </button>
    </div>
  </div>
</Modal>
<Modal
  isOpen={isGenerateRankModalOpen}
  onClose={() => {
    setIsGenerateRankModalOpen(false);
    setSelectedExamIdForRank(null);
    setRankList([]);
  }}
  title={t("examination.examGroupOld.createExam.modals.generateRank.title")}
  size="full"
>
  <div className="p-6 space-y-6 bg-white rounded-lg shadow-lg overflow-y-auto max-h-[80vh]">
    <div>
      <label className="block text-sm font-semibold text-gray-700">{t("examination.examGroupOld.createExam.modals.generateRank.exam")}</label>
      <input
        type="text"
        value={exams.find((e) => e.id === selectedExamIdForRank)?.name || "Exam 1"}
        readOnly
        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100"
      />
    </div>
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.admissionNo")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.rollNo")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.class")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.section")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.studentName")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.result")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.percentage")}</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t("examination.examGroupOld.createExam.modals.generateRank.table.rank")}</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {rankList.map((item) => (
            <tr key={item.id}>
              <td className="px-4 py-2 whitespace-nowrap">{item.admissionNo}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.rollNo}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.class}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.section}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.studentName}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.result}</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.percentage}%</td>
              <td className="px-4 py-2 whitespace-nowrap">{item.rank}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="flex justify-end">
      <button
        onClick={() => {
          // Placeholder for rank generation logic
          const updatedRankList = rankList.map((item, index) => ({
            ...item,
            rank: index + 1,
          }));
          setRankList(updatedRankList);
          const rankDataToSave = updatedRankList.map((item) => ({
            exam: exams.find((e) => e.id === selectedExamIdForRank)?.name || "Exam 1",
            admission_no: item.admissionNo,
            roll_no: item.rollNo,
            class: item.class,
            section: item.section,
            student_name: item.studentName,
            result: item.result,
            percentage: item.percentage,
            rank: item.rank,
            exam_id: selectedExamIdForRank,
            timestamp: "2025-08-21 19:00", // Current date and time
          }));
          console.log("Rank data to be sent to backend:", rankDataToSave);
          toast.custom((toastId) => (
            <Toast
              type="success"
              message={t("examination.examGroupOld.createExam.toast.ranksGenerated")}
              onClose={() => toast.dismiss(toastId.id)}
            />
          ));
        }}
        className="px-4 py-2 bg-[#4E99AD] text-white font-medium rounded-md hover:bg-[#4E99AD]/80 focus:outline-none focus:ring-2 focus:ring-[#4E99AD] focus:ring-offset-2"
      >
        {t("examination.examGroupOld.createExam.modals.generateRank.generateRank")}
      </button>
    </div>
  </div>
</Modal>
    </Stack>
  );
}