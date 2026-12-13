// Export all homework related APIs
export * from './homework';

// Re-export academic APIs commonly used with homework
export { fetchClasses } from '../academics/classes';
export { fetchSections } from '../academics/sections';
export { fetchSubjectGroups } from '../academics/subject-group';
export { fetchSubjects, fetchSubjectsOriginal } from '../academics/subjects';
