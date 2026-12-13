// import * as yup from 'yup';
// import { useTranslation } from "react-i18next";

// export const topicSchema = () => {
//   const { t } = useTranslation();

//   return yup.object({
//     classId: yup.string().required(t('lessonPlan.topic.Class is required')),
//     sectionId: yup.string().required(t('lessonPlan.topic.Section is required')),
//     subjectGroupId: yup.string().required(t('lessonPlan.topic..Subject Group is required')),
//     subjectId: yup.string().required(t('lessonPlan.topic.Subject is required')),
//     lessonId: yup.string().required(t('lessonPlan.topic.Lesson is required')),
//     topicNames: yup.array().of(
//       yup.string()
//         .required(t('lessonPlan.topic.Topic name is required'))
//         .min(1, t('lessonPlan.topic.Topic name must be at least 1 character'))
//         .max(200, t('lessonPlan.topic.Topic name must be less than 200 characters'))
//     )
//     .min(1, t('lessonPlan.topic.At least one topic name is required'))
//     .required(t('lessonPlan.topic.Topic names are required')),
//   });
// };
// export type TopicFormData = yup.InferType<ReturnType<typeof topicSchema>>;


import * as yup from 'yup';
import { useForm, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import i18n from '@/i18n';

/**
 * Validation schema for Topic creation.
 * Pass any runtime data you need for custom validation (e.g. existing topic names).
 */
export const topicSchema = (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _existingTopics: Array<{ id?: number; name: string }> = []   // keep signature for future use
) =>
  yup.object().shape({
    classId: yup
      .string()
      .required(i18n.t('lessonPlan.topic.Class is required')),

    sectionId: yup
      .string()
      .required(i18n.t('lessonPlan.topic.Section is required')),

    subjectGroupId: yup
      .string()
      .required(i18n.t('lessonPlan.topic.Subject Group is required')),

    subjectId: yup
      .string()
      .required(i18n.t('lessonPlan.topic.Subject is required')),

    lessonId: yup
      .string()
      .required(i18n.t('lessonPlan.topic.Lesson is required')),

    topicNames: yup
      .array()
      .of(
        yup
          .string()
          .required(i18n.t('lessonPlan.topic.Topic name is required'))
          .min(1, i18n.t('lessonPlan.topic.Topic name must be at least 1 character'))
          .max(200, i18n.t('lessonPlan.topic.Topic name must be less than 200 characters'))
      )
      .min(1, i18n.t('lessonPlan.topic.At least one topic name is required'))
      .required(i18n.t('lessonPlan.topic.Topic names are required')),
  });

/**
 * Hook that returns a fully configured react-hook-form instance for the Topic form.
 */
export function useTopicForm(
  existingTopics: Array<{ id?: number; name: string }> = []
) {
  const schema = topicSchema(existingTopics);

  return useForm<yup.InferType<typeof schema>>({
    resolver: yupResolver(schema),
    defaultValues: {
      classId: '',
      sectionId: '',
      subjectGroupId: '',
      subjectId: '',
      lessonId: '',
      topicNames: [''],
    },
  });
}

/* Inferred type – always matches the current schema */
export type TopicFormData = yup.InferType<ReturnType<typeof topicSchema>>;










