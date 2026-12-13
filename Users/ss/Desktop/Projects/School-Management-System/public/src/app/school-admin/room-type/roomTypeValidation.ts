import * as yup from 'yup';
import { useForm, SubmitHandler } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import i18n from '@/i18n';

// Validation schema for RoomType creation
export const roomTypeSchema = (existingRoomTypes: Array<{ id?: number; name: string }>) =>
  yup.object().shape({
    name: yup
      .string()
      .required(i18n.t('roomType.form.validation.nameRequired')),
    description: yup.string().notRequired(),
  });

export function useRoomTypeForm(existingRoomTypes: Array<{ id?: number; name: string }>) {
  const schema = roomTypeSchema(existingRoomTypes);
  return useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      description: '',
    },
  });
}
