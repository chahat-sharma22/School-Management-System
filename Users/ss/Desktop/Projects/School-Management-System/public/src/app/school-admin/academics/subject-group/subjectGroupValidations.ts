import * as yup from 'yup';

// Validation schema for subject group creation
export const subjectGroupSchema = (existingGroups: Array<{ id?: number, classId: number, sectionIds: number[] }>) =>
  yup.object().shape({
    name: yup.string().required('Subject group name is required'),
    classId: yup
      .number()
      .typeError('Class is required')
      .required('Class is required'),
    sectionIds: yup
      .array()
      .of(yup.number())
      .min(1, 'At least one section is required')
      .required('Section is required'),
    subjectIds: yup
      .array()
      .of(yup.number())
      .min(1, 'At least one subject is required')
      .required('Subject is required'),
    description: yup.string().notRequired(),
  }).test(
    'unique-class-section',
    'A subject group for this class and section combination already exists.',
    function (values) {
      if (!values || !values.classId || !values.sectionIds) return true;
      
      // Check if any existing group has the same class and exact same sections
      return !existingGroups.some(
        (group) =>
          group.classId === values.classId &&
          group.sectionIds.length === values.sectionIds.length &&
          group.sectionIds.every((sid: number) => values.sectionIds.includes(sid)) &&
          values.sectionIds.every((sid: number | undefined) => sid !== undefined && group.sectionIds.includes(sid))
      );
    }
  );

// Example hook for use in a form
import { useForm, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

export function useSubjectGroupForm(existingGroups: Array<{ id?: number, classId: number, sectionIds: number[] }>) {
  const schema = subjectGroupSchema(existingGroups);
  return useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      classId: 0, // Fix: should be a number
      sectionIds: [],
      subjectIds: [],
      description: '',
    },
  });
}
