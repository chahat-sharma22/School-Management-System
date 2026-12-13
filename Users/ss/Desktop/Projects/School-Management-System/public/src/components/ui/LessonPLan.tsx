/* eslint-disable max-len */
"use client";
import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { HiOutlinePlus, HiPencil, HiEye, HiTrash } from "react-icons/hi";
import { useRouter } from "next/navigation";
import ConfirmModal from "./ConfirmModal";
import Toast from "./Toast";
import { deleteLessonPlan } from "@/lib/api/lesson-plan/manage-lesson-plan";
import { CircularProgress } from "@mui/material";
import { getModuleActions } from "../layout/sidebar/sidebarUtils";

export interface LessonPlanItem {
  subject: string;
  code: string;
  class_name?: string;
  timeFrom: string;
  timeTo: string;
  teacher: string;
  lessonPlanId?: number;
  timetable_id?: number;
  active?: boolean;
}

export interface LessonPlanProps {
  LessonPlan: Record<string, LessonPlanItem[]>;
  disabled?: boolean;
  loading?: boolean;
  selectedTeacher?: number;
  itemLabel?: string;
  className?: string;
  currentMonth?: string;
  onLessonPlanUpdate?: (updatedLessonPlan: Record<string, LessonPlanItem[]>) => void;
  handleSearch?: (date: Date) => void;
}

function getTimeSlots(LessonPlan: Record<string, LessonPlanItem[]>): string[] {
  const slots = new Set<string>();
  Object.values(LessonPlan).forEach((items) => {
    items.forEach((item) => slots.add(item.timeFrom));
  });
  return Array.from(slots).sort((a, b) => a.localeCompare(b));
}

function getUniquePeriods(items: LessonPlanItem[]): LessonPlanItem[] {
  const seen = new Set<string>();
  const unique: LessonPlanItem[] = [];
  let hasDuplicate = false;

  for (const item of items) {
    const key = `${item.subject}-${item.timeFrom}-${item.timeTo}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    } else {
      hasDuplicate = true;
    }
  }

  if (hasDuplicate) {
    toast.custom((t) => (
      <Toast type="warning" message="Duplicate subjects detected for a day!" onClose={() => toast.dismiss(t.id)} />
    ));
  }

  return unique;
}

const LessonPlanGrid: React.FC<{
  LessonPlan: Record<string, LessonPlanItem[]>;
  disabled?: boolean;
  loading?: boolean;
  selectedTeacher?: number;
  itemLabel?: string;
  days: { name: string; date: string; fullDate: string }[];
  onPrevWeek: () => void;
  onNextWeek: () => void;
  startDate: string;
  endDate: string;
  currentMonth?: string;
  onLessonPlanUpdate?: (updatedLessonPlan: Record<string, LessonPlanItem[]>) => void;
}> = ({
  LessonPlan,
  days,
  onPrevWeek,
  onNextWeek,
  startDate,
  endDate,
  onLessonPlanUpdate,
  disabled,
  loading,
  selectedTeacher
}) => {
    const timeSlots = getTimeSlots(LessonPlan);
    const router = useRouter();
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [lessonPlanToDelete, setLessonPlanToDelete] = useState<{
      id: number;
      day: string;
      time: string;
    } | null>(null);

    const handleAddLessonPlan = (period: LessonPlanItem, day: { name: string; date: string; fullDate: string }): void => {
      const queryParams = new URLSearchParams({
        class_name: period.class_name || "",
        subject: period.subject,
        code: period.code,
        time_from: period.timeFrom,
        time_to: period.timeTo,
        weekday: day.name,
        date: day.fullDate,
        timetable: period.timetable_id?.toString() || ""
      }).toString();

      router.push(`/school-admin/lesson-plan/manage-lesson-plan/add?${queryParams}&selectedTeacher=${selectedTeacher}`);
    };
    const actions = getModuleActions("Lesson Plan", "Manage Lesson Plan");


    const handleEditLessonPlan = (lessonPlanId: number): void => {
      router.push(`/school-admin/lesson-plan/manage-lesson-plan/edit/${lessonPlanId}?selectedTeacher=${selectedTeacher}`);
    };

    const handleViewLessonPlan = (lessonPlanId: number): void => {
      router.push(`/school-admin/lesson-plan/manage-lesson-plan/view/${lessonPlanId}?selectedTeacher=${selectedTeacher}`);
    };

    const handleDeleteLessonPlan = (lessonPlanId: number, day: string, time: string): void => {
      setLessonPlanToDelete({ id: lessonPlanId, day, time });
      setDeleteModalOpen(true);
    };

    const confirmDelete = async (): Promise<void> => {
      if (!lessonPlanToDelete) return;

      try {
        await deleteLessonPlan(lessonPlanToDelete.id);
        toast.custom((t) => (
          <Toast type="info" message="Lesson plan deleted successfully!" onClose={() => toast.dismiss(t.id)} />
        ));

        // Update the LessonPlan state to revert to plus sign
        const updatedLessonPlan = { ...LessonPlan };
        const dayPeriods = updatedLessonPlan[lessonPlanToDelete.day] || [];
        const updatedPeriods = dayPeriods.map((period) =>
          period.timeFrom === lessonPlanToDelete.time ? { ...period, lessonPlanId: undefined, active: false } : period
        );
        updatedLessonPlan[lessonPlanToDelete.day] = updatedPeriods;

        if (onLessonPlanUpdate) {
          onLessonPlanUpdate(updatedLessonPlan);
        }
      } catch (error) {
        console.error("Failed to delete lesson plan:", error);
      } finally {
        setDeleteModalOpen(false);
        setLessonPlanToDelete(null);
      }
    };

    return (
      <div className={`bg-white rounded-lg shadow-md border border-gray-50 overflow-x-auto ${disabled ? "hidden" : ""}`}>
        <div className="flex justify-between items-center px-4 py-2">
          <button
            onClick={onPrevWeek}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            aria-label="Previous week"
          >
            &lt;
          </button>
          <span className="uppercase font-medium">
            {startDate} <span className="font-bold">TO</span> {endDate}
          </span>
          <button
            onClick={onNextWeek}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            aria-label="Next week"
          >
            &gt;
          </button>
        </div>
        <div className="relative">
          {loading && (
            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center backdrop-blur-[1.8px] bg-white/40 z-10">
              <CircularProgress />
            </div>
          )}
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="bg-[#4E99AD]/7">
                {days.map((day) => (
                  <th
                    key={day.name}
                    className="px-4 py-3 text-center text-sm tracking-wider uppercase font-semibold text-[#4E99AD] border-b border-l"
                  >
                    <div>{day.name}</div>
                    <div className="text-xs text-gray-500 mt-1">{day.date}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((time) => (
                <tr key={time}>
                  {days.map((day) => {
                    const dayPeriods = LessonPlan[day.name] || [];
                    const period = dayPeriods.find((p) => p.timeFrom === time);

                    if (period) {
                      // Check if lesson plan exists (active=true and has lessonPlanId)
                      const hasLessonPlan = period.active && period.lessonPlanId;
                      return (
                        <td key={`${day.name}-${time}`} className="px-2 py-3 border-b border-l border-gray-200">
                          <div className="flex items-start justify-between bg-[#4E99AD]/7 border border-[#4E99AD]/7 rounded p-2 text-sm relative">
                            <div className="flex-1">
                              <div className="font-semibold flex justify-between items-center text-[#4E99AD] mb-1">
                                {period.subject} ({period.code})
                              </div>
                              <div className="text-gray-500 mb-1">{period.class_name}</div>
                              <div className="text-gray-500 truncate">{period.teacher}</div>
                              <div className="text-gray-500 text-xs mt-1">
                                {period.timeFrom} ~ {period.timeTo}
                              </div>
                            </div>
                            <div className="flex flex-col gap-1 ml-2">
                              {hasLessonPlan ? (
                                // Show action icons when lesson plan exists
                                <div className="flex gap-1">
                                  {actions?.includes("EDIT") && (
                                    <button
                                      className="text-[#4E99AD] hover:text-[#4E99AD]/80 p-1 rounded transition-colors cursor-pointer"
                                      onClick={() => handleEditLessonPlan(period.lessonPlanId!)}
                                      title="Edit Lesson Plan"
                                      aria-label="Edit lesson plan"
                                    >
                                      <HiPencil size={18} />
                                    </button>
                                  )}
                                  {actions?.includes("VIEW") && (
                                    <button
                                      className="text-[#4E99AD] hover:text-green-800 p-1 rounded transition-colors cursor-pointer"
                                      onClick={() => handleViewLessonPlan(period.lessonPlanId!)}
                                      title="View Lesson Plan"
                                      aria-label="View lesson plan"
                                    >
                                      <HiEye size={18} />
                                    </button>
                                  )}
                                  {actions?.includes("DELETE") && (
                                    <button
                                      className="text-[#4E99AD] hover:text-red-800 p-1 rounded transition-colors cursor-pointer"
                                      onClick={() => handleDeleteLessonPlan(period.lessonPlanId!, day.name, time)}
                                      title="Delete Lesson Plan"
                                      aria-label="Delete lesson plan"
                                    >
                                      <HiTrash size={18} />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                // Show plus icon when no lesson plan exists
                                <>
                                  {actions?.includes("ADD") && (
                                    <button
                                      className="text-[#4E99AD] hover:text-[#4E99AD]/80 p-1 cursor-pointer rounded transition-colors"
                                      onClick={() => handleAddLessonPlan(period, day)}
                                      title="Add Lesson Plan"
                                      aria-label="Add lesson plan"
                                    >
                                      <HiOutlinePlus size={20} />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td key={`${day.name}-${time}`} className="px-2 py-3 border-b border-l border-gray-200">
                        <div className="h-16 flex items-center italic lowercase justify-center text-gray-400 text-xs">
                          Free
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ConfirmModal
          isOpen={deleteModalOpen}
          onClose={() => {
            setDeleteModalOpen(false);
            setLessonPlanToDelete(null);
          }}
          onConfirm={confirmDelete}
          title="Delete Lesson Plan?"
          message="Are you sure you want to delete this lesson plan? This action cannot be undone."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          type="delete"
        />
      </div>
    );
  };

const LessonPlan: React.FC<LessonPlanProps> = ({
  LessonPlan,
  disabled,
  loading,
  selectedTeacher,
  itemLabel = "Subject",
  className = "",
  currentMonth,
  onLessonPlanUpdate,
  handleSearch
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [days, setDays] = useState<{ name: string; date: string; fullDate: string }[]>([]);
  useEffect(() => {
    const updateDays = (): void => {
      const newDays = [];
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay() + (currentDate.getDay() === 0 ? -6 : 1));

      for (let i = 0; i < 6; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);

        const displayDate = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric"
        });

        // Fix: Use local date values instead of ISO string to avoid timezone issues
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        const fullDate = `${day}-${month}-${year}`;

        newDays.push({
          name: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i],
          date: displayDate,
          fullDate
        });
      }

      setDays(newDays);
    };

    updateDays();
  }, [currentDate]);

  const handlePrevWeek = (): void => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() - 7);
      if (handleSearch) handleSearch(newDate);
      return newDate;
    });
  };

  const handleNextWeek = (): void => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + 7);
      if (handleSearch) handleSearch(newDate);
      return newDate;
    });
  };

  const startDate = days.length > 0 ? days[0].date : "";
  const endDate = days.length > 0 ? days[days.length - 1].date : "";

  const uniqueLessonPlan: Record<string, LessonPlanItem[]> = {};
  Object.entries(LessonPlan).forEach(([day, items]) => {
    uniqueLessonPlan[day] = getUniquePeriods(items);
  });

  return (
    <div className={className}>
      <LessonPlanGrid
        disabled={disabled}
        loading={loading}
        LessonPlan={uniqueLessonPlan}
        selectedTeacher={selectedTeacher}
        itemLabel={itemLabel}
        days={days}
        onPrevWeek={handlePrevWeek}
        onNextWeek={handleNextWeek}
        startDate={startDate}
        endDate={endDate}
        currentMonth={currentMonth}
        onLessonPlanUpdate={onLessonPlanUpdate}
      />
    </div>
  );
};

export default LessonPlan;
