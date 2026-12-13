import * as yup from 'yup';

export const lessonSchema = yup.object({
  classId: yup.string().required('Class is required'),
  sectionId: yup.string().required('Section is required'),
  subjectGroupId: yup.string().required('Subject Group is required'),
  subjectId: yup.string().required('Subject is required'),
  lessonNames: yup.array().of(
    yup.string().required('Lesson name is required').min(1, 'Lesson name must be at least 1 character').max(100, 'Lesson name must be less than 100 characters')
  ).min(1, 'At least one lesson name is required').required('Lesson names are required'),
});

export type LessonFormData = yup.InferType<typeof lessonSchema>; 