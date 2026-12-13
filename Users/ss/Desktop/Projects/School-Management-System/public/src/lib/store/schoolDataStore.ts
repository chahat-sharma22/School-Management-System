import { create } from 'zustand';

interface Section {
  id: number;
  name: string;
}

interface Class {
  id: number;
  name: string;
  code: string;
  description: string;
  sections: number[];
}

interface SubjectGroup {
  id: number;
  name: string;
  class_: number | { id: number; name: string };
  subjects: (number | { id: number; name: string })[];
  sections: (number | { id: number; name: string })[];
  tenant: number;
  description?: string;
}

interface SchoolDataState {
  classes: Class[];
  sections: Section[];
  subjectGroups: SubjectGroup[];
  setClasses: (classes: Class[]) => void;
  setSections: (sections: Section[]) => void;
  updateClass: (updatedClass: Class) => void;
  deleteClass: (classId: number) => void;
  addClass: (newClass: Class) => void;
  setSubjectGroups: (groups: SubjectGroup[]) => void;
  fetchAll: () => Promise<void>;
}

import { fetchClasses } from '@/lib/api/academics/classes';
import { fetchSubjectGroups } from '@/lib/api/academics/subject-group';

export const useSchoolDataStore = create<SchoolDataState>((set) => ({
  classes: [],
  sections: [],
  subjectGroups: [],
  setClasses: (classes) => set({ classes }),
  setSections: (sections) => set({ sections }),
  updateClass: (updatedClass) =>
    set((state) => ({
      classes: state.classes.map((cls) =>
        cls.id === updatedClass.id ? { ...cls, ...updatedClass } : cls
      ),
    })),
  deleteClass: (classId) =>
    set((state) => ({
      classes: state.classes.filter((cls) => cls.id !== classId),
    })),
  addClass: (newClass) =>
    set((state) => ({
      classes: [newClass, ...state.classes],
    })),
  setSubjectGroups: (subjectGroups) => set({ subjectGroups }),
  fetchAll: async () => {
    const classData = await fetchClasses();
    const classes = classData.map((cls: any) => ({
      id: cls.id,
      name: cls.name,
      code: cls.code,
      description: cls.description,
      sections: cls.sections || [],
    }));
    const groupRes = await fetchSubjectGroups();
    let groupsData = groupRes;
    if (groupRes && typeof groupRes === 'object' && 'result' in groupRes) {
      groupsData = groupRes.result;
    }
    set({
      classes,
      subjectGroups: Array.isArray(groupsData) ? groupsData.reverse() : [],
    });
  },
})); 