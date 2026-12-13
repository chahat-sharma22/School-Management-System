import { useState, useEffect } from 'react';
import { trytonApiCall } from '@/lib/utils';

export type Staff = {
  id: number;
  firstName: string;
  lastName: string;
  attachmentUrl: string | null;
};

export type Class = {
  id: number;
  name: string;
};

export type Section = {
  id: number;
  name: string;
};

export type Student = {
  id: number;
  firstName: string;
  lastName: string;
  admissionNo: string;
  rollNumber: number;
  classId: number;
  sectionId: number;
  gender: string;
  dateOfBirth: string;
  category: string;
  mobileNumber: string;
  status: string;
  email: string;
};

export const useStaff = (role: string, classId: number | null, sectionId: number | null) => {
  const [staffData, setStaffData] = useState<Staff[]>([]);
  const [classData, setClassData] = useState<Class[]>([]);
  const [sectionData, setSectionData] = useState<Section[]>([]);
  const [studentData, setStudentData] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Staff API payload
  const staffApiPayload = {
    jsonrpc: '2.0',
    method: 'model.school.staff.search_read',
    id: 1,
    params: [
      [['role.name', '=', role]],
      0,
      null,
      null,
      ['first_name', 'last_name', 'attachment_url'],
      {},
    ],
  };

  // Class API payload
  const classApiPayload = {
    jsonrpc: '2.0',
    method: 'model.school.class.search_read',
    id: 1,
    params: [
      [], // Fetch all classes
      0,
      null,
      null,
      ['id', 'name'],
      {},
    ],
  };

  // Section API payload
  const sectionApiPayload = (classId: number) => ({
    jsonrpc: '2.0',
    method: 'model.school.class.search_read',
    id: 1,
    params: [[["id","=",classId]],0,null,null, ['id', 'sections.name'], {}],
  });

  // Student API payload
  const studentApiPayload = (classId: number, sectionId: number) => ({
    jsonrpc: '2.0',
    method: 'model.school.student.search_read',
    id: 1,
    params: [
      [['status', '=', 'active'], ['class_sections.class_', '=', classId], ['class_sections.section', '=', sectionId]],
      0,
      10,
      null,
      [
        'id',
        'admission_no',
        'first_name',
        'last_name',
        'roll_number',
        'class_',
        'section',
        'gender',
        'date_of_birth',
        'category',
        'mobile_number',
        'status',
        'email',
      ],
      {},
    ],
  });

  // Fetch staff data
  const fetchStaff = async () => {
    try {
      const staffJson = await trytonApiCall(staffApiPayload);

      if (staffJson && staffJson.length > 0) {
        const transformedStaff = staffJson.map((staff: any) => ({
          id: staff.id,
          firstName: staff.first_name || '',
          lastName: staff.last_name || '',
          attachmentUrl: staff.attachment_url || null,
        }));
        setStaffData(transformedStaff);
      } else {
        setStaffData([]);
      }
    } catch (err) {
      console.error(`Error fetching staff data for role ${role}:`, err);
      setError('Failed to fetch staff data');
      setStaffData([]);
    }
  };

  // Fetch class data
  const fetchClasses = async () => {
    try {
      const classJson = await trytonApiCall(classApiPayload);

      if (classJson && classJson.length > 0) {
        const transformedClasses = classJson.map((classItem: any) => ({
          id: classItem.id,
          name: classItem.name || 'Unnamed Class',
        }));
        setClassData(transformedClasses);
      } else {
        setClassData([]);
      }
    } catch (err) {
      console.error('Error fetching class data:', err);
      setError('Failed to fetch class data');
      setClassData([]);
    }
  };

  // Fetch section data
  const fetchSections = async (classId: number) => {
    try {
      const sectionJson = await trytonApiCall(sectionApiPayload(classId));

      if (sectionJson && sectionJson.length > 0 && sectionJson[0]['sections.']) {
        const transformedSections = sectionJson[0]['sections.'].map((section: any, index: number) => ({
          id: section.id || index + 1, // Fallback ID if not provided
          name: section.name || 'Unnamed Section',
        }));
        setSectionData(transformedSections);
      } else {
        setSectionData([]);
      }
    } catch (err) {
      console.error(`Error fetching sections for class ${classId}:`, err);
      setError('Failed to fetch sections');
      setSectionData([]);
    }
  };

  // Fetch student data
  const fetchStudents = async (classId: number, sectionId: number) => {
    try {
      const studentJson = await trytonApiCall(studentApiPayload(classId, sectionId));

      if (studentJson && studentJson.length > 0) {
        const transformedStudents = studentJson.map((student: any) => ({
          id: student.id,
          firstName: student.first_name || '',
          lastName: student.last_name || '',
          admissionNo: student.admission_no || '',
          rollNumber: student.roll_number || 0,
          classId: student.class_ || classId,
          sectionId: student.section || sectionId,
          gender: student.gender || '',
          dateOfBirth: student.date_of_birth || '',
          category: student.category || '',
          mobileNumber: student.mobile_number || '',
          status: student.status || 'active',
          email: student.email || '',
        }));
        setStudentData(transformedStudents);
      } else {
        setStudentData([]);
      }
    } catch (err) {
      console.error(`Error fetching students for class ${classId} and section ${sectionId}:`, err);
      setError('Failed to fetch student data');
      setStudentData([]);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (role !== 'student') {
          await fetchStaff();
          return;
        }
        if (!classId) {
          await fetchClasses();
          return;
        }
        await fetchSections(classId);
        if (sectionId) {
          await fetchStudents(classId, sectionId);
        }
      } catch (err) {
        console.error('Error in loadData:', err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [role, classId, sectionId]);

  const refetch = () => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (role !== 'student') {
          await fetchStaff();
          return;
        }
        if (!classId) {
          await fetchClasses();
          return;
        }
        await fetchSections(classId);
        if (sectionId) {
          await fetchStudents(classId, sectionId);
        }
      } catch (err) {
        console.error('Error in refetch:', err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  };

  return {
    staffData,
    classData,
    sectionData,
    studentData,
    loading,
    error,
    refetch,
  };
};