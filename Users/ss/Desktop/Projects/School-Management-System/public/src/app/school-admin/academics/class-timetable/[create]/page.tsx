"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { fetchSubjectGroups } from "@/lib/api/academics/subject-group";
import { fetchSubjects } from "@/lib/api/academics/subjects";
import { createTimetable, updateTimetable, checkTeacherConflicts } from "@/lib/api/academics/timetable";
import Toast from "@/components/ui/Toast";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { listStaff } from "@/lib/api/academics/class-teacher";
import { useSearchParams } from "next/navigation";
import { searchTimetablesByClassSection } from "@/lib/api/academics/timetable";
import { deleteTimetable } from "@/lib/api/academics/timetable";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { RiDeleteBin5Fill } from "react-icons/ri";
import { Clock } from "lucide-react";
import { PiChalkboardTeacherDuotone } from "react-icons/pi";
import { useTranslation } from "react-i18next";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const initialRow = {
  subject: "",
  staff: "",
  timeFrom: "",
  timeTo: "",
  roomNo: ""
};

type TimetableRow = {
  id?: number;
  subject: string;
  staff: any;
  timeFrom: string;
  timeTo: string;
  roomNo: string;
};

type TimetableState = {
  [key in (typeof days)[number]]: TimetableRow[];
};

export default function StudentTimetableCreatePage() {
  const { t } = useTranslation();
  const [criteria, setCriteria] = useState({
    class: "",
    section: "",
    subjectGroup: ""
  });

  const [timeParams, setTimeParams] = useState({
    startTime: "",
    duration: "",
    interval: "0",
    roomNo: ""
  });

  const [timetable, setTimetable] = useState<TimetableState>({
    Monday: [initialRow],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
    Saturday: []
  });

  const [originalTimetable, setOriginalTimetable] = useState<TimetableState>({
    Monday: [],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
    Saturday: []
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [errors, setErrors] = useState<any>({});
  const [activeDay, setActiveDay] = useState<string>(days[0]);
  const [classOptions, setClassOptions] = useState<{ id: number; name: string; sections: number[] }[]>([]);
  const [sectionOptions, setSectionOptions] = useState<{ id: number; name: string }[]>([]);
  const [subjectGroupOptions, setSubjectGroupOptions] = useState<
    {
      id: number;
      name: string;
      class_: number;
      sections: number[];
      subjects: number[];
    }[]
  >([]);
  const [showForm, setShowForm] = useState(false);
  const [allSubjects, setAllSubjects] = useState<{ id: number; name: string }[]>([]);
  const [teacherOptions, setTeacherOptions] = useState<{ value: string; label: string }[]>([]);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [deleteModal, setDeleteModal] = useState<{
    day: keyof TimetableState;
    index: number;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [rowIds, setRowIds] = useState<number[]>([]);

  useEffect(() => {
    const savedTimeParams = localStorage.getItem("timetableQuickSetup");
    if (savedTimeParams) {
      try {
        setTimeParams(JSON.parse(savedTimeParams));
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("timetableQuickSetup", JSON.stringify(timeParams));
  }, [timeParams]);

  useEffect(() => {
    async function fetchStaff() {
      const staffRes = await listStaff();
      let staffArr = [];
      if (Array.isArray(staffRes)) staffArr = staffRes;
      else if (staffRes && staffRes.result && Array.isArray(staffRes.result)) staffArr = staffRes.result;
      setTeacherOptions(
        staffArr
          .filter((s: any) => !s.is_disabled)
          .map((t: any) => ({
            value: String(t.id),
            label: `${t.first_name} ${t.last_name} (${t.staff_id || "No ID"})`
          }))
      );
    }
    fetchStaff();
  }, []);

  useEffect(() => {
    fetchClasses().then((data) => {
      const arr = Array.isArray(data?.result) ? data.result : data;
      setClassOptions(arr || []);
    });
    fetchSections().then((data) => {
      let sectionsData: any[] = [];
      if (data && typeof data === "object" && "sections" in data) {
        sectionsData = (data as { sections: any[] }).sections || [];
      } else if (data && typeof data === "object" && "result" in data) {
        const result = (data as { result: unknown }).result;
        sectionsData = Array.isArray(result) ? result : [];
      } else if (Array.isArray(data)) {
        sectionsData = data as any[];
      }
      setSectionOptions(sectionsData);
    });
    fetchSubjectGroups().then((data) => {
      const arr = Array.isArray(data?.result) ? data.result : data;
      setSubjectGroupOptions(arr || []);
    });
    fetchSubjects().then((data) => {
      setAllSubjects(Array.isArray(data) ? data : []);
    });
  }, []);

  useEffect(() => {
    const classParam = searchParams.get("class");
    const sectionParam = searchParams.get("section");
    if (classParam && sectionParam) {
      setCriteria({
        ...criteria,
        class: classParam,
        section: sectionParam,
        subjectGroup: ""
      });
      if (classOptions.length > 0 && sectionOptions.length > 0) {
        handleSearch();
      }
    }
  }, [searchParams, classOptions, sectionOptions]);

  useEffect(() => {
    if (criteria.class && criteria.section) {
      searchTimetablesByClassSection(Number(criteria.class), Number(criteria.section)).then((res) => {
        const arr = Array.isArray(res?.result) ? res.result : res;
        const grouped: TimetableState = {
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: []
        };
        const ids: number[] = [];
        arr?.forEach((item: any) => {
          const day = (item.day || "").charAt(0).toUpperCase() + (item.day || "").slice(1).toLowerCase();
          if (!grouped[day]) grouped[day] = [];
          grouped[day].push({
            id: item.id,
            subject: String(item.subject),
            staff: item.staff,
            timeFrom: item.time_from
              ? `${item.time_from.hour.toString().padStart(2, "0")}:${item.time_from.minute
                  .toString()
                  .padStart(2, "0")}`
              : "",
            timeTo: item.time_to
              ? `${item.time_to.hour.toString().padStart(2, "0")}:${item.time_to.minute.toString().padStart(2, "0")}`
              : "",
            roomNo: item.room_no || ""
          });
          if (item.id) ids.push(item.id);
        });
        setTimetable(grouped);
        setOriginalTimetable(grouped);
        setRowIds(ids);
      });
    }
  }, [criteria.class, criteria.section]);

  const selectedClassObj = classOptions.find((cls) => String(cls.id) === criteria.class);
  const filteredSections =
    selectedClassObj && Array.isArray(selectedClassObj.sections)
      ? sectionOptions.filter((sec) => selectedClassObj.sections.includes(Number(sec.id)))
      : [];
  const filteredSubjectGroups =
    selectedClassObj && criteria.section
      ? subjectGroupOptions.filter(
          (sg) =>
            sg.class_ === selectedClassObj.id &&
            Array.isArray(sg.sections) &&
            sg.sections.includes(Number(criteria.section))
        )
      : [];
  const selectedSubjectGroupObj = filteredSubjectGroups.find((sg) => String(sg.id) === criteria.subjectGroup);
  const subjectOptionsForGroup =
    selectedSubjectGroupObj && Array.isArray(selectedSubjectGroupObj.subjects)
      ? selectedSubjectGroupObj.subjects.map((subjId: number) => {
          const subj = allSubjects?.find?.((s: any) => s.id === subjId);
          return {
            value: String(subjId),
            label: subj ? subj.name : `Subject ${subjId}`
          };
        })
      : [];

  const addMinutesToTime = (timeStr: string, minutes: number): string => {
    const [hours, mins] = timeStr.split(":").map(Number);
    const totalMinutes = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMins = totalMinutes % 60;
    return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`;
  };

  const addRow = (day: keyof TimetableState) => {
    const rows = timetable[day];
    let newTimeFrom = timeParams.startTime;
    let newTimeTo = "";
    const duration = parseInt(timeParams.duration) || 0;
    const interval = parseInt(timeParams.interval) || 0;
    let roomNo = timeParams.roomNo || "";

    if (rows.length > 0) {
      const lastRow = rows[rows.length - 1];
      if (lastRow.roomNo) {
        roomNo = lastRow.roomNo;
      }
      if (lastRow.timeTo) {
        newTimeFrom = addMinutesToTime(lastRow.timeTo, interval);
      } else if (lastRow.timeFrom) {
        newTimeFrom = addMinutesToTime(lastRow.timeFrom, duration + interval);
      }
    }

    if (newTimeFrom && duration) {
      newTimeTo = addMinutesToTime(newTimeFrom, duration);
    }

    const newRow = {
      subject: "",
      staff: "",
      timeFrom: newTimeFrom,
      timeTo: newTimeTo,
      roomNo: roomNo
    };

    setTimetable({
      ...timetable,
      [day]: [...rows, newRow]
    });
  };

  const requestDeleteRow = (day: keyof TimetableState, index: number) => {
    setDeleteModal({ day, index });
  };

  const confirmDeleteRow = async () => {
    if (!deleteModal) return;
    const { day, index } = deleteModal;
    const row = timetable[day][index];
    setDeleting(true);
    if (row && row.id) {
      try {
        await deleteTimetable(row.id);
        toast.custom((tItems) => (
          <Toast
            type="success"
            message={t("classTimetableCreate.toast.periodDeleted")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
        setRowIds((prev) => prev.filter((id) => id !== row.id));
      } catch (err) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("classTimetableCreate.toast.periodDeleteFailed")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
        setDeleting(false);
        setDeleteModal(null);
        return;
      }
    }
    const updated = [...timetable[day]];
    updated.splice(index, 1);
    setTimetable({ ...timetable, [day]: updated });
    setDeleting(false);
    setDeleteModal(null);
  };

  const initializeTimetableForSubjectGroup = () => {
    if (!selectedSubjectGroupObj || !Array.isArray(selectedSubjectGroupObj.subjects)) {
      return;
    }

    const subjectRows = selectedSubjectGroupObj.subjects.map((subjId: number) => ({
      subject: String(subjId),
      staff: "",
      timeFrom: "",
      timeTo: "",
      roomNo: timeParams.roomNo || ""
    }));

    const newTimetable: TimetableState = {
      Monday: timetable.Monday.length === 0 ? subjectRows : timetable.Monday,
      Tuesday: timetable.Tuesday.length === 0 ? subjectRows : timetable.Tuesday,
      Wednesday: timetable.Wednesday.length === 0 ? subjectRows : timetable.Wednesday,
      Thursday: timetable.Thursday.length === 0 ? subjectRows : timetable.Thursday,
      Friday: timetable.Friday.length === 0 ? subjectRows : timetable.Friday,
      Saturday: timetable.Saturday.length === 0 ? subjectRows : timetable.Saturday
    };

    setTimetable(newTimetable);
  };

  const handleSearch = async () => {
    if (!criteria.class || !criteria.section || !criteria.subjectGroup) {
      return;
    }

    setShowForm(true);

    try {
      const existingData = await searchTimetablesByClassSection(Number(criteria.class), Number(criteria.section));
      if (existingData && existingData.length > 0) {
        const existingTimetable: TimetableState = {
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: []
        };
        const formatTime = (timeObj: any): string => {
          if (!timeObj || typeof timeObj !== "object") return "";
          const hour = String(timeObj.hour).padStart(2, "0");
          const minute = String(timeObj.minute).padStart(2, "0");
          return `${hour}:${minute}`;
        };

        existingData.forEach((item: any) => {
          const day = (item.day.charAt(0).toUpperCase() + item.day.slice(1)) as keyof TimetableState;
          existingTimetable[day].push({
            id: item.id,
            subject: String(item.subject),
            staff: String(item.staff),
            timeFrom: formatTime(item.time_from),
            timeTo: formatTime(item.time_to),
            roomNo: item.room_no || ""
          });
        });
        setTimetable(existingTimetable);
        setOriginalTimetable(existingTimetable);
        setIsEditMode(true);

        toast.custom((tItem: any) => (
          <Toast
            type="info"
            message={t("classTimetableCreate.toast.existingLoaded")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        setIsEditMode(false);
        setOriginalTimetable({
          Monday: [],
          Tuesday: [],
          Wednesday: [],
          Thursday: [],
          Friday: [],
          Saturday: []
        });
        initializeTimetableForSubjectGroup();
      }
    } catch (error) {
      console.error("Error fetching existing timetable:", error);
      setIsEditMode(false);
      setOriginalTimetable({
        Monday: [],
        Tuesday: [],
        Wednesday: [],
        Thursday: [],
        Friday: [],
        Saturday: []
      });
      initializeTimetableForSubjectGroup();
    }
  };

  const validate = () => {
    const newErrors: any = {};
    if (!criteria.class) newErrors.class = true;
    if (!criteria.section) newErrors.section = true;
    if (!criteria.subjectGroup) newErrors.subjectGroup = true;
    if (!timeParams.startTime) newErrors.startTime = true;
    if (!timeParams.duration) newErrors.duration = true;
    if (!timeParams.interval) newErrors.interval = true;
    Object.entries(timetable).forEach(([day, rows]) => {
      rows.forEach((row, idx) => {
        if (!row.subject || !row.staff || !row.timeFrom || !row.timeTo) {
          if (!newErrors[day]) newErrors[day] = {};
          newErrors[day][idx] = true;
        }
      });
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const hasTimetableChanged = (day: keyof TimetableState): boolean => {
    const currentRows = timetable[day] || [];
    const originalRows = originalTimetable[day] || [];

    if (currentRows.length !== originalRows.length) {
      return true;
    }

    for (let i = 0; i < currentRows.length; i++) {
      const current = currentRows[i];
      const original = originalRows[i];

      if (!original) return true;

      if (
        current.subject !== original.subject ||
        current.staff !== original.staff ||
        current.timeFrom !== original.timeFrom ||
        current.timeTo !== original.timeTo ||
        current.roomNo !== original.roomNo
      ) {
        return true;
      }
    }

    return false;
  };

  const hasValidDataForDay = (day: keyof TimetableState) =>
    timetable[day]?.some((row) => row.subject && row.staff && row.timeFrom && row.timeTo);

  const canSave = days.some(
    (day) =>
      hasValidDataForDay(day as keyof TimetableState) &&
      (isEditMode ? hasTimetableChanged(day as keyof TimetableState) : true)
  );

  const handleSave = async () => {
    console.log("[DEBUG] Starting save process for all days with valid data");
    console.log("[DEBUG] Current timetable state:", timetable);

    const allRowsToSave: { day: string; rows: TimetableRow[] }[] = [];
    days.forEach((day) => {
      const validRows = timetable[day as keyof TimetableState]?.filter(
        (row) => row.subject && row.staff && row.timeFrom && row.timeTo
      );
      if (validRows && validRows.length > 0) {
        allRowsToSave.push({ day, rows: validRows });
      }
    });

    if (allRowsToSave.length === 0) {
      toast.custom((tItems) => (
        <Toast
          type="error"
          message={t("classTimetableCreate.toast.noValidData")}
          onClose={() => toast.dismiss(tItems.id)}
        />
      ));
      return;
    }

    for (const { day, rows } of allRowsToSave) {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];

        for (let j = i + 1; j < rows.length; j++) {
          const otherRow = rows[j];
          if (row.timeFrom === otherRow.timeFrom && row.timeTo === otherRow.timeTo) {
            toast.custom((tItems) => (
              <Toast
                type="error"
                message={t("classTimetableCreate.toast.sameTimeError")}
                onClose={() => toast.dismiss(tItems.id)}
              />
            ));
            return;
          }
          if (
            row.subject === otherRow.subject &&
            row.timeFrom === otherRow.timeFrom &&
            row.timeTo === otherRow.timeTo
          ) {
            toast.custom((tItems) => (
              <Toast
                type="error"
                message={t("classTimetableCreate.toast.sameSubjectError")}
                onClose={() => toast.dismiss(tItems.id)}
              />
            ));
            return;
          }
          if (
            row.staff === otherRow.staff &&
            isTimeOverlap(row.timeFrom, row.timeTo, otherRow.timeFrom, otherRow.timeTo)
          ) {
            toast.custom((tItems) => (
              <Toast
                type="error"
                message={t("classTimetableCreate.toast.teacherOverlapError")}
                onClose={() => toast.dismiss(tItems.id)}
              />
            ));
            return;
          }
        }

        try {
          const currentRowIndex =
            timetable[day as keyof TimetableState]?.findIndex(
              (r) =>
                r.subject === row.subject &&
                r.staff === row.staff &&
                r.timeFrom === row.timeFrom &&
                r.timeTo === row.timeTo
            ) || 0;

          const conflictResult = await checkComprehensiveTeacherConflict(
            row.staff,
            day,
            row.timeFrom,
            row.timeTo,
            currentRowIndex
          );

          if (conflictResult.hasConflict) {
            toast.custom((tItems) => (
              <Toast
                type="error"
                message={t("classTimetableCreate.toast.teacherConflict")}
                onClose={() => toast.dismiss(tItems.id)}
              />
            ));
            return;
          }
        } catch (error) {
          console.error("Error checking teacher conflict during save:", error);
        }
      }
    }

    try {
      console.log(
        "[DEBUG] Saving timetable for days:",
        allRowsToSave.map((d) => d.day)
      );

      if (isEditMode) {
        const updatePromises: Promise<void>[] = [];
        const createPayloads: any[] = [];

        allRowsToSave.forEach(({ day, rows }) => {
          const existingRecords = rows.filter((row) => row.id);
          const newRecords = rows.filter((row) => !row.id);

          existingRecords.forEach((row) => {
            console.log(`[DEBUG] Updating record with ID ${row.id} on ${day}:`, row);
            updatePromises.push(
              updateTimetable(
                row.id!,
                {
                  subject: Number(row.subject),
                  staff: Number(row.staff),
                  time_from: row.timeFrom + ":00",
                  time_to: row.timeTo + ":00",
                  interval: Number(timeParams.duration),
                  class_: Number(criteria.class),
                  section: Number(criteria.section),
                  subject_group: Number(criteria.subjectGroup),
                  room_no: row.roomNo,
                  day: day.toLowerCase()
                },
                true
              )
            );
          });

          if (newRecords.length > 0) {
            console.log(`[DEBUG] Creating new records for ${day}:`, newRecords);
            createPayloads.push(
              ...newRecords.map((row) => ({
                subject: Number(row.subject),
                staff: Number(row.staff),
                time_from: row.timeFrom + ":00",
                time_to: row.timeTo + ":00",
                interval: Number(timeParams.duration),
                class_: Number(criteria.class),
                section: Number(criteria.section),
                subject_group: Number(criteria.subjectGroup),
                room_no: row.roomNo,
                day: day.toLowerCase()
              }))
            );
          }
        });

        if (createPayloads.length > 0) {
          await createTimetable(createPayloads, true);
        }
        await Promise.all(updatePromises);

        setOriginalTimetable(timetable);

        toast.custom((tItem: any) => (
          <Toast
            type="success"
            message={t("classTimetableCreate.toast.timetableUpdated")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        const createPayload = allRowsToSave.flatMap(({ day, rows }) =>
          rows.map((row) => ({
            subject: Number(row.subject),
            staff: Number(row.staff),
            time_from: row.timeFrom + ":00",
            time_to: row.timeTo + ":00",
            interval: Number(timeParams.duration),
            class_: Number(criteria.class),
            section: Number(criteria.section),
            subject_group: Number(criteria.subjectGroup),
            room_no: row.roomNo,
            day: day.toLowerCase()
          }))
        );

        await createTimetable(createPayload, true);

        toast.custom((tItem: any) => (
          <Toast
            type="success"
            message={t("classTimetableCreate.toast.timetableSaved")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));

        router.push(`/school-admin/academics/class-timetable?class=${criteria.class}&section=${criteria.section}`);
      }
    } catch (err: any) {
      console.error("Error saving timetable:", err);
      if (err.message && err.message.includes("Teacher Conflict")) {
        toast.custom((tItem: any) => (
          <Toast
            type="error"
            message={t("classTimetableCreate.toast.teacherConflict")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        toast.custom((tItem: any) => (
          <Toast
            type="error"
            message={t("classTimetableCreate.toast.saveFailed")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      }
    }
  };

  const applyQuickSetup = () => {
    if (!timeParams.startTime || !timeParams.duration || !timetable[activeDay] || timetable[activeDay].length === 0) {
      toast.custom((tItems) => (
        <Toast
          type="error"
          message={t("classTimetableCreate.toast.quickSetupError")}
          onClose={() => toast.dismiss(tItems.id)}
        />
      ));
      return;
    }

    const duration = parseInt(timeParams.duration);
    const interval = parseInt(timeParams.interval) || 0;
    let currentStartTime = timeParams.startTime;

    const updatedRows = timetable[activeDay].map((row) => {
      const timeFrom = currentStartTime;
      const timeTo = addMinutesToTime(currentStartTime, duration);
      currentStartTime = addMinutesToTime(timeTo, interval);
      return {
        ...row,
        timeFrom,
        timeTo,
        roomNo: timeParams.roomNo || ""
      };
    });

    setTimetable({
      ...timetable,
      [activeDay]: updatedRows
    });

    toast.custom((tItems) => (
      <Toast
        type="info"
        message={t("classTimetableCreate.toast.quickSetupApplied", { day: activeDay })}
        onClose={() => toast.dismiss(tItems.id)}
      />
    ));
  };

  const applyQuickSetupToAllDays = () => {
    if (!timeParams.startTime || !timeParams.duration || !selectedSubjectGroupObj) {
      toast.custom((tItem: any) => (
        <Toast
          type="error"
          message={t("classTimetableCreate.toast.quickSetupAllError")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }

    const startTime = timeParams.startTime;
    const duration = parseInt(timeParams.duration);
    const interval = parseInt(timeParams.interval) || 0;
    const roomNo = timeParams.roomNo || "";

    const calculateTimeSlots = () => {
      const subjects = selectedSubjectGroupObj.subjects || [];
      let currentStartTime = startTime;

      return subjects.map((subjId: number) => {
        const timeFrom = currentStartTime;
        const timeTo = addMinutesToTime(currentStartTime, duration);
        currentStartTime = addMinutesToTime(timeTo, interval);
        return {
          subject: String(subjId),
          staff: "",
          timeFrom,
          timeTo,
          roomNo
        };
      });
    };

    const timeSlots = calculateTimeSlots();
    const hasValidData = (dayRows: TimetableRow[]) =>
      dayRows &&
      dayRows.length > 0 &&
      dayRows.some((row) => row.subject || row.staff || row.timeFrom || row.timeTo || row.roomNo);

    const daysToPreserve: string[] = [];
    const daysToOverwrite: string[] = [];
    const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    weekdays.forEach((day) => {
      if (hasValidData(timetable[day as keyof TimetableState])) {
        daysToPreserve.push(day);
      } else {
        daysToOverwrite.push(day);
      }
    });

    if (daysToPreserve.length > 0) {
      const confirmOverwrite = window.confirm(
        t("classTimetableCreate.confirmOverwrite", {
          days: daysToPreserve.join(", "),
          emptyDays: daysToOverwrite.join(", ") || "none"
        })
      );

      if (confirmOverwrite) {
        const newTimetable: TimetableState = {
          Monday: [...timeSlots],
          Tuesday: [...timeSlots],
          Wednesday: [...timeSlots],
          Thursday: [...timeSlots],
          Friday: [...timeSlots],
          Saturday: [...timeSlots]
        };
        setTimetable(newTimetable);

        toast.custom((tItem: any) => (
          <Toast
            type="info"
            message={t("classTimetableCreate.toast.quickSetupAll")}
            onClose={() => toast.dismiss(tItem.id)}
          />
        ));
      } else {
        const newTimetable: TimetableState = {
          Monday: hasValidData(timetable.Monday) ? timetable.Monday : [...timeSlots],
          Tuesday: hasValidData(timetable.Tuesday) ? timetable.Tuesday : [...timeSlots],
          Wednesday: hasValidData(timetable.Wednesday) ? timetable.Wednesday : [...timeSlots],
          Thursday: hasValidData(timetable.Thursday) ? timetable.Thursday : [...timeSlots],
          Friday: hasValidData(timetable.Friday) ? timetable.Friday : [...timeSlots],
          Saturday: hasValidData(timetable.Saturday) ? timetable.Saturday : [...timeSlots]
        };
        setTimetable(newTimetable);

        if (daysToOverwrite.length > 0) {
          toast.custom((tItem: any) => (
            <Toast
              type="info"
              message={t("classTimetableCreate.toast.quickSetupEmptyDays")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        } else {
          toast.custom((tItem: any) => (
            <Toast
              type="info"
              message={t("classTimetableCreate.toast.allDaysHaveData")}
              onClose={() => toast.dismiss(tItem.id)}
            />
          ));
        }
      }
    } else {
      const newTimetable: TimetableState = {
        Monday: [...timeSlots],
        Tuesday: [...timeSlots],
        Wednesday: [...timeSlots],
        Thursday: [...timeSlots],
        Friday: [...timeSlots],
        Saturday: [...timeSlots]
      };
      setTimetable(newTimetable);

      toast.custom((tItem: any) => (
        <Toast
          type="info"
          message={t("classTimetableCreate.toast.quickSetupAll")}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      // toast.custom((tItems) => (
      //       <Toast
      //         type="error"
      //         message={conflictResult.message || t("classTimetableCreate.toast.teacherConflict")}
      //         onClose={() => toast.dismiss(tItems.id)}
      //       />
      //     ));
    }
  };

  const isTimeOverlap = (start1: string, end1: string, start2: string, end2: string) => {
    if (!start1 || !end1 || !start2 || !end2) return false;
    const toMinutes = (t: string) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    };
    const s1 = toMinutes(start1);
    const e1 = toMinutes(end1);
    const s2 = toMinutes(start2);
    const e2 = toMinutes(end2);
    return s1 < e2 && s2 < e1;
  };

  const checkComprehensiveTeacherConflict = async (
    teacherId: string,
    day: string,
    timeFrom: string,
    timeTo: string,
    currentRowIndex: number
  ): Promise<{ hasConflict: boolean; message?: string }> => {
    if (!teacherId || !timeFrom || !timeTo) return { hasConflict: false };

    try {
      const currentRow = timetable[day as keyof TimetableState]?.[currentRowIndex];
      const excludeId = currentRow?.id;

      const conflictResult = await checkTeacherConflicts(
        Number(teacherId),
        day.toLowerCase(),
        timeFrom + ":00",
        timeTo + ":00",
        excludeId
      );

      if (conflictResult.hasConflict) {
        return {
          hasConflict: true,
          message: t("classTimetableCreate.toast.teacherConflictMsg", { day })
        };
      }

      const dayRows = timetable[day as keyof TimetableState] || [];
      for (let i = 0; i < dayRows.length; i++) {
        if (i === currentRowIndex) continue;
        const row = dayRows[i];
        if (
          row.staff === teacherId &&
          row.timeFrom &&
          row.timeTo &&
          isTimeOverlap(timeFrom, timeTo, row.timeFrom, row.timeTo)
        ) {
          return {
            hasConflict: true,
            message: t("classTimetableCreate.toast.teacherConflictMsg", { day })
          };
        }
      }

      return { hasConflict: false };
    } catch (error) {
      console.error("Error checking teacher conflict:", error);
      return { hasConflict: false };
    }
  };

  const handleRowChange = async (
    day: keyof TimetableState,
    index: number,
    field: keyof TimetableRow,
    value: string
  ) => {
    const updated = [...timetable[day]];

    if (field === "timeFrom" || field === "timeTo") {
      const newRow = { ...updated[index], [field]: value };
      if (newRow.timeFrom && newRow.timeTo && newRow.timeFrom === newRow.timeTo) {
        toast.custom((tItems) => (
          <Toast
            type="error"
            message={t("classTimetableCreate.toast.periodTimeSameError")}
            onClose={() => toast.dismiss(tItems.id)}
          />
        ));
        return;
      }

      if (newRow.staff && newRow.timeFrom && newRow.timeTo) {
        const conflictResult = await checkComprehensiveTeacherConflict(
          newRow.staff,
          day,
          newRow.timeFrom,
          newRow.timeTo,
          index
        );

        if (conflictResult.hasConflict) {
          toast.custom((tItems) => (
            <Toast
              type="error"
              message={conflictResult.message || t("classTimetableCreate.toast.teacherConflict")}
              onClose={() => toast.dismiss(tItems.id)}
            />
          ));
          return;
        }
      }

      updated[index] = newRow;
    } else if (field === "staff") {
      const newRow = { ...updated[index], [field]: value };

      if (value && newRow.timeFrom && newRow.timeTo) {
        const conflictResult = await checkComprehensiveTeacherConflict(
          value,
          day,
          newRow.timeFrom,
          newRow.timeTo,
          index
        );

        if (conflictResult.hasConflict) {
          toast.custom((tItems) => (
            <Toast
              type="error"
              message={conflictResult.message || t("classTimetableCreate.toast.teacherConflict")}
              onClose={() => toast.dismiss(tItems.id)}
            />
          ));
          return;
        }
      }

      updated[index] = newRow;
    } else {
      (updated[index] as any)[field] = value;
    }

    setTimetable({ ...timetable, [day]: updated });
  };

  return (
    <div className="relative mx-auto">
      <div className="mx-auto rounded-lg bg-white shadow p-4 max-w-screen-2xl w-full">
        <div className="flex items-center justify-between">
          <div className="flex items-center ">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <PiChalkboardTeacherDuotone size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-normal font-heading font-sans leading-none tracking-wide text-gray-800">
                {t("classTimetableCreate.title")}
              </h2>
              <div className="text-[12.5px] font-normal font-heading tracking-wide text-gray-600 mt-1">
                {t("classTimetableCreate.subtitle")}
              </div>
            </div>
          </div>
          <button
            className=" flex justify-end items-center bg-[#4E99AD] text-white hover:bg-gray-300 px-3 py-1.5 rounded shadow"
            onClick={() => router.push("/school-admin/academics/class-timetable")}
          >
            {t("classTimetableCreate.backButton")}
          </button>
        </div>
        <div className="flex flex-wrap items-end gap-2 mt-4">
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("classTimetableCreate.classLabel")} required>
              <select
                value={criteria.class}
                onChange={(e) =>
                  setCriteria({
                    ...criteria,
                    class: e.target.value,
                    section: "",
                    subjectGroup: ""
                  })
                }
                className="flex-1 h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">{t("classTimetableCreate.classLabel")}</option>
                {classOptions.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("classTimetableCreate.sectionLabel")} required>
              <select
                value={criteria.section}
                onChange={(e) => setCriteria({ ...criteria, section: e.target.value })}
                className="flex-1 h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!criteria.class}
              >
                <option value="">{t("classTimetableCreate.sectionLabel")}</option>
                {filteredSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex-1 min-w-[200px]">
            <FormField label={t("classTimetableCreate.subjectGroupLabel")} required>
              <select
                value={criteria.subjectGroup}
                onChange={(e) => setCriteria({ ...criteria, subjectGroup: e.target.value })}
                className="flex-1 h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!criteria.class}
              >
                <option value="">{t("classTimetableCreate.subjectGroupLabel")}</option>
                {filteredSubjectGroups.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              disabled={!criteria.class || !criteria.section || !criteria.subjectGroup}
              className="px-3 py-1.5 mb-2 bg-[#4E99AD] text-white rounded"
            >
              {t("classTimetableCreate.searchButton")}
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <>
          <div className="flex flex-col gap-4 bg-white p-4 mt-4 rounded-md shadow">
            <h2 className="text-lg font-normal font-heading capitalize">{t("classTimetableCreate.quickSetupTitle")}</h2>
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex-1 min-w-[200px]">
                <FormField label={t("classTimetableCreate.startTimeLabel")} required>
                  <Input
                    type="time"
                    value={timeParams.startTime}
                    onChange={(e) =>
                      setTimeParams({
                        ...timeParams,
                        startTime: e.target.value
                      })
                    }
                    className={errors.startTime ? "border-red-500" : ""}
                  />
                </FormField>
              </div>
              <div className="flex-1 min-w-[200px]">
                <FormField label={t("classTimetableCreate.durationLabel")} required>
                  <Input
                    type="text"
                    value={timeParams.duration}
                    onChange={(e) =>
                      setTimeParams({
                        ...timeParams,
                        duration: e.target.value
                      })
                    }
                    onKeyDown={(e) => {
                      if (
                        !/[0-9]/.test(e.key) &&
                        e.key !== "Backspace" &&
                        e.key !== "Delete" &&
                        e.key !== "ArrowLeft" &&
                        e.key !== "ArrowRight" &&
                        e.key !== "Tab"
                      ) {
                        e.preventDefault();
                      }
                    }}
                    placeholder={t("classTimetableCreate.durationLabel")}
                    className={errors.duration ? "border-red-500" : ""}
                  />
                </FormField>
              </div>
              <div className="flex-1 min-w-[200px]">
                <FormField label={t("classTimetableCreate.intervalLabel")} required>
                  <Input
                    type="text"
                    value={timeParams.interval}
                    onChange={(e) =>
                      setTimeParams({
                        ...timeParams,
                        interval: e.target.value
                      })
                    }
                    onKeyDown={(e) => {
                      if (
                        !/[0-9]/.test(e.key) &&
                        e.key !== "Backspace" &&
                        e.key !== "Delete" &&
                        e.key !== "ArrowLeft" &&
                        e.key !== "ArrowRight" &&
                        e.key !== "Tab"
                      ) {
                        e.preventDefault();
                      }
                    }}
                    placeholder={t("classTimetableCreate.intervalLabel")}
                    className={errors.interval ? "border-red-500" : ""}
                  />
                </FormField>
              </div>
              <div className="flex-1 min-w-[200px]">
                <FormField label={t("classTimetableCreate.roomNoLabel")}>
                  <Input
                    value={timeParams.roomNo}
                    onChange={(e) => setTimeParams({ ...timeParams, roomNo: e.target.value })}
                    placeholder={t("classTimetableCreate.roomNoLabel")}
                  />
                </FormField>
              </div>
              <div className="flex items-center mb-2 gap-1">
                <button className="px-3 py-1.5 bg-[#4E99AD] text-white rounded" onClick={applyQuickSetup}>
                  {t("classTimetableCreate.applyButton")}
                </button>
              </div>
            </div>
          </div>

          <div className="flex mt-6">
            {days.map((day) => (
              <button
                key={day}
                className={`px-4 py-2 rounded-t font-normal tracking-wider focus:outline-none transition-all duration-300 ease-in-out ${
                  activeDay === day
                    ? "text-[#4E99AD] tracking-wide border-b-2 border-[#4E99AD] shadow-md"
                    : "bg-transparent text-gray-600"
                }`}
                onClick={() => setActiveDay(day)}
              >
                {day}
              </button>
            ))}
            <button
              className="ml-auto px-4 py-1.5 rounded-tr-md font-medium bg-[#4E99AD] text-white transition-colors"
              onClick={() => addRow(activeDay as keyof TimetableState)}
              disabled={activeDay === "Sunday"}
              type="button"
            >
              {t("classTimetableCreate.addNewButton")}
            </button>
          </div>
          <div className="space-y-2 bg-white flex-1 p-4 rounded-b-md">
            <div className="flex gap-2 font-medium uppercase whitespace-nowrap text-left text-sm text-gray-600 mb-1">
              <span className="w-[250px]">{t("classTimetableCreate.tableHeaders.subject")}</span>
              <span className="w-[250px]">{t("classTimetableCreate.tableHeaders.staff")}</span>
              <span className="w-[200px]">{t("classTimetableCreate.tableHeaders.timeFrom")}</span>
              <span className="w-[200px]">{t("classTimetableCreate.tableHeaders.timeTo")}</span>
              <span className="w-[200px]">{t("classTimetableCreate.tableHeaders.roomNo")}</span>
              <span className="w-[30px]"></span>
            </div>
            {timetable[activeDay]?.map((row, index) => {
              const assignedStaffIds = timetable[activeDay]
                .map((r, i) =>
                  i !== index && r.staff && r.timeFrom && r.timeTo
                    ? { staff: r.staff, timeFrom: r.timeFrom, timeTo: r.timeTo }
                    : null
                )
                .filter(Boolean);

              const availableTeacherOptions = teacherOptions.filter((opt) => {
                return !assignedStaffIds.some((assigned) => {
                  if (!assigned) return false;
                  return (
                    String(assigned.staff) === String(opt.value) &&
                    isTimeOverlap(row.timeFrom, row.timeTo, assigned.timeFrom, assigned.timeTo)
                  );
                });
              });
              return (
                <div
                  className={`flex gap-2 items-center w-full ${errors[activeDay]?.[index] ? "bg-red-50" : ""}`}
                  key={index}
                >
                  <div className="w-[250px]">
                    <select
                      className={`w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 ${
                        errors[activeDay]?.[index] ? "border-red-500" : ""
                      }`}
                      value={row.subject}
                      onChange={(e) =>
                        handleRowChange(activeDay as keyof TimetableState, index, "subject", e.target.value)
                      }
                      required
                    >
                      <option className="text-red-500" value="">
                        {t("classTimetableCreate.selectSubject")}
                      </option>
                      {subjectOptionsForGroup.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-[250px]">
                    <select
                      className={`w-full h-9 rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 ${
                        errors[activeDay]?.[index] ? "border-red-500" : ""
                      }`}
                      value={row.staff}
                      onChange={(e) =>
                        handleRowChange(activeDay as keyof TimetableState, index, "staff", e.target.value)
                      }
                      required
                    >
                      <option value="">{t("classTimetableCreate.selectStaff")}</option>
                      {availableTeacherOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-[200px] relative">
                    <Input
                      type="time"
                      value={row.timeFrom}
                      onChange={(e) => handleRowChange(activeDay, index, "timeFrom", e.target.value)}
                      required
                      className={`w-full h-9 pr-10 ${errors[activeDay]?.[index] ? "border-red-500" : ""}`}
                    />
                    <Clock className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                  </div>
                  <div className="w-[200px]">
                    <Input
                      type="time"
                      value={row.timeTo}
                      onChange={(e) =>
                        handleRowChange(activeDay as keyof TimetableState, index, "timeTo", e.target.value)
                      }
                      required
                      className={errors[activeDay]?.[index] ? "border-red-500" : ""}
                    />
                  </div>
                  <div className="w-[180px] text-center">
                    <Input
                      placeholder={t("classTimetableCreate.tableHeaders.roomNo")}
                      value={row.roomNo}
                      onChange={(e) =>
                        handleRowChange(activeDay as keyof TimetableState, index, "roomNo", e.target.value)
                      }
                    />
                  </div>
                  <div className="w-[35px]">
                    <button
                      className="bg-red-500 text-white text-center rounded-md p-1.5 w-full"
                      onClick={() => requestDeleteRow(activeDay as keyof TimetableState, index)}
                    >
                      <RiDeleteBin5Fill size={24} />
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end mt-6">
              <Button onClick={handleSave} disabled={!canSave}>
                {isEditMode ? t("classTimetableCreate.updateButton") : t("classTimetableCreate.saveButton")}
              </Button>
            </div>
          </div>
        </>
      )}
      <ConfirmModal
        isOpen={!!deleteModal}
        onClose={() => setDeleteModal(null)}
        onConfirm={confirmDeleteRow}
        title={t("classTimetableCreate.deleteModal.title")}
        message={t("classTimetableCreate.deleteModal.message")}
        confirmLabel={
          deleting ? t("classTimetableCreate.deleteModal.deleting") : t("classTimetableCreate.deleteModal.confirm")
        }
        cancelLabel={t("classTimetableCreate.deleteModal.cancel")}
      />
    </div>
  );
}
