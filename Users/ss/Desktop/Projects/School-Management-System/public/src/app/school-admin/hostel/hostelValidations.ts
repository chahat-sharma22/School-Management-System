import * as yup from 'yup';
import { useForm, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import i18n from '@/i18n';

// Validation schema for hostel creation
export const hostelSchema = (existingHostels: Array<{ id?: number; name: string; type: string }>) =>
  yup.object().shape({
    name: yup.string().required(i18n.t('hostel.form.validation.nameRequired')),
    type: yup
      .string()
      .oneOf(['boys', 'girls', 'mixed', ""], i18n.t('hostel.form.validation.typeInvalid'))
      .required(i18n.t('hostel.form.validation.typeRequired')),
    address: yup.string(),
    intake: yup
      .number()
      .typeError(i18n.t('hostel.form.validation.intakeNumber')),
    description: yup.string().notRequired(),
  });

export function useHostelForm(existingHostels: Array<{ id?: number; name: string; type: string }>) {
  const schema = hostelSchema(existingHostels);
  return useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      type: undefined,
      address: '',
      intake: undefined,
      description: '',
    },
  });
}