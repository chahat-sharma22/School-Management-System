import { trytonApiCall } from "@/lib/utils";

// CREATE timetable entry with teacher conflict checking
export async function createTimetable(
  timetables: Array<{
  subject: number;
  staff: number;
  time_from: string;
  time_to: string;
  interval: number;
  class_: number;
  section: number;
  subject_group: number;
  room_no: string;
  day: string;
  }>,
  checkConflicts: boolean = true
) {
  // Check for teacher conflicts before creating
  if (checkConflicts) {
    for (const timetable of timetables) {
      const conflictCheck = await checkTeacherConflicts(
        timetable.staff,
        timetable.day,
        timetable.time_from,
        timetable.time_to
      );
      
      // if (conflictCheck.hasConflict) {
      //   // Create a custom error that won't trigger the automatic toast in utils.ts
      //   const error = new Error(`Teacher Conflict: ${conflictCheck.message}. Teacher cannot be assigned to multiple classes at the same time.`);
      //   (error as any).isTeacherConflict = true; // Mark as teacher conflict
      //   throw error;
      // }
    }
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.create",
    id: 1,
    params: [timetables, {}],
  };
  return trytonApiCall(body);
}

// READ timetable entry by id
export async function readTimetable(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.read",
    id: 1,
    params: [
      [id],
      [
        "id",
        "subject",
        "staff",
        "time_from",
        "time_to",
        "interval",
        "day",
        "room_no",
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

// UPDATE timetable entry by id with teacher conflict checking
export async function updateTimetable(
  id: number,
  updates: Partial<{
  subject?: number;
  staff?: number;
  time_from?: string;
  time_to?: string;
  interval?: number;
  class_?: number;
  section?: number;
  subject_group?: number;
  room_no?: string;
  day?: string;
  }>,
  checkConflicts: boolean = true
) {
  // Check for teacher conflicts before updating
  if (checkConflicts && (updates.staff || updates.day || updates.time_from || updates.time_to)) {
    // Get current record to use for conflict checking
    const currentRecord = await readTimetable(id);
    
    const staffId = updates.staff || currentRecord.staff;
    const day = updates.day || currentRecord.day;
    const timeFrom = updates.time_from || currentRecord.time_from;
    const timeTo = updates.time_to || currentRecord.time_to;
    
    const conflictCheck = await checkTeacherConflicts(
      staffId,
      day,
      timeFrom,
      timeTo,
      id // Exclude current record
    );
    
    // if (conflictCheck.hasConflict) {
    //   throw new Error(`Teacher Conflict: ${conflictCheck.message}. Teacher cannot be assigned to multiple classes at the same time.`);
    // }
  }

  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.write",
    id: 1,
    params: [[id], updates, {}],
  };
  return trytonApiCall(body);
}

// DELETE timetable entry by id
export async function deleteTimetable(id: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.delete",
    id: 1,
    params: [[id], {}],
  };
  return trytonApiCall(body);
}

// SEARCH timetable entries by class and section
export async function searchTimetablesByClassSection(
  classId: number,
  sectionId: number
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.search_read",
    id: 1,
    params: [
      [
          ["class_", "=", classId],
        ["section", "=", sectionId],
      ],
      0, // offset
      100, // limit
      null, // context (if needed, otherwise null)
      [
        "id",
        "subject",
        "staff",
        "time_from",
        "time_to",
        "interval",
        "day",
        "room_no",
        "subject_group",
        "class_",
        "section",
      ],
      { order: "day time_from" },
    ],
  };
  return trytonApiCall(body);
}

export async function searchTimetablesByStaff(staffId: number) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.search_read",
    id: 1,
    params: [
      [
        ["staff", "=", staffId],
      ],
      0, // offset
      100, // limit
      null, // context
      [
        "id",
        "subject",
        "staff",
        "time_from",
        "time_to",
        "interval",
        "day",
        "room_no",
        "subject_group",
        "class_",
        "section",
      ],
      { order: "day time_from" },
    ],
  };
  return trytonApiCall(body);
}

// Check teacher availability for a specific time slot
export async function checkTeacherAvailability(
  staffId: number,
  day: string,
  timeFrom: string,
  timeTo: string,
  excludeId?: number // For updates, exclude current record
) {
  const body = {
    jsonrpc: "2.0",
    method: "model.school.class.timetable.search_read",
    id: 1,
    params: [
      [
        ["staff", "=", staffId],
        ["day", "=", day], // Only check conflicts on the same day
        ...(excludeId ? [["id", "!=", excludeId]] : []), // Exclude current record for updates
      ],
      0, // offset
      100, // limit to get all conflicts
      null, // context
      [
        "id",
        "subject",
        "staff",
        "time_from",
        "time_to",
        "day",
        "class_",
        "section",
      ],
      {},
    ],
  };
  return trytonApiCall(body);
}

// Check for teacher conflicts across all timetables
export async function checkTeacherConflicts(
  staffId: number,
  day: string,
  timeFrom: string,
  timeTo: string,
  excludeId?: number
) {
  try {
    console.log(`[DEBUG] API: Checking conflicts for teacher ${staffId} on ${day} from ${timeFrom} to ${timeTo}`);
    
    const allTeacherSchedules = await checkTeacherAvailability(staffId, day, timeFrom, timeTo, excludeId);
    
    console.log(`[DEBUG] API: Found ${allTeacherSchedules?.length || 0} existing schedules for teacher ${staffId} on ${day}`);
    
    if (allTeacherSchedules && Array.isArray(allTeacherSchedules) && allTeacherSchedules.length > 0) {
      // Check for time overlaps
      const overlappingConflicts = allTeacherSchedules.filter((schedule: any) => {
        const scheduleTimeFrom = schedule.time_from;
        const scheduleTimeTo = schedule.time_to;
        
        console.log(`[DEBUG] API: Comparing with schedule ${schedule.id}: ${scheduleTimeFrom} - ${scheduleTimeTo}`);
        
        // Check if the new time slot overlaps with existing schedule
        // Overlap occurs when:
        // 1. New start time is before existing end time AND new end time is after existing start time
        // 2. Or existing start time is before new end time AND existing end time is after new start time
        const hasOverlap = (
          (timeFrom < scheduleTimeTo && timeTo > scheduleTimeFrom) ||
          (scheduleTimeFrom < timeTo && scheduleTimeTo > timeFrom)
        );
        
        console.log(`[DEBUG] API: Overlap detected: ${hasOverlap}`);
        return hasOverlap;
      });
      
      if (overlappingConflicts.length > 0) {
        // Teacher has conflicts
        const conflictDetails = overlappingConflicts.map((conflict: any) => ({
          id: conflict.id,
          subject: conflict.subject,
          class: conflict.class_,
          section: conflict.section,
          timeFrom: conflict.time_from,
          timeTo: conflict.time_to,
          day: conflict.day
        }));
        
        console.log(`[DEBUG] API: Conflicts found:`, conflictDetails);
        
        return {
          hasConflict: true,
          conflicts: conflictDetails,
          message: `Teacher is already assigned to ${overlappingConflicts.length} other class(es) on ${day} at this time`
        };
      }
    }
    
    console.log(`[DEBUG] API: No conflicts found`);
    return {
      hasConflict: false,
      conflicts: [],
      message: "Teacher is available at this time"
    };
  } catch (error) {
    console.error("Error checking teacher conflicts:", error);
    throw new Error("Failed to check teacher availability");
  }
}
