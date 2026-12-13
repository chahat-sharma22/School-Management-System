import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import { Input } from '../ui/Input';
import Stack from '../ui/Stack';

interface StudentPortal {
  name: string;
  rollNumber: string;
  class: string;
  section: string;
  email: string;
  phone: string;
}

interface StudentPortalFormProps {
  studentPortal?: StudentPortal;
  onSubmit: (data: StudentPortal) => void;
  onCancel: () => void;
  loading?: boolean;
}

const initialState: StudentPortal = {
  name: '',
  rollNumber: '',
  class: '',
  section: '',
  email: '',
  phone: '',
};

export default function StudentPortalForm({ studentPortal, onSubmit, onCancel, loading }: StudentPortalFormProps) {
  const [form, setForm] = useState<StudentPortal>(initialState);
  const [errors, setErrors] = useState<Partial<Record<keyof StudentPortal, string>>>({});

  useEffect(() => {
    if (studentPortal) {
      setForm({
        name: studentPortal.name || '',
        rollNumber: studentPortal.rollNumber || '',
        class: studentPortal.class || '',
        section: studentPortal.section || '',
        email: studentPortal.email || '',
        phone: studentPortal.phone || '',
      });
    }
  }, [studentPortal]);

  const validate = () => {
    const errs: Partial<Record<keyof StudentPortal, string>> = {};
    if (!form.name) {
      errs.name = 'Name is required';
    } else if (!/^[A-Za-z\s]+$/.test(form.name)) {
      errs.name = 'Name can only contain letters and spaces';
    }
    if (!form.rollNumber) errs.rollNumber = 'Roll Number is required';
    if (!form.class) errs.class = 'Class is required';
    if (!form.section) errs.section = 'Section is required';
    if (!form.email) errs.email = 'Email is required';
    if (!form.phone) errs.phone = 'Phone is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-screen-2xl w-full">
      <Stack direction="col" gap={4}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="name">Name</label>
          <Input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            disabled={loading}
            error={errors.name}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="rollNumber">Roll Number</label>
          <Input
            id="rollNumber"
            name="rollNumber"
            type="text"
            value={form.rollNumber}
            onChange={handleChange}
            disabled={loading}
            error={errors.rollNumber}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="class">Class</label>
          <Input
            id="class"
            name="class"
            type="text"
            value={form.class}
            onChange={handleChange}
            disabled={loading}
            error={errors.class}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="section">Section</label>
          <Input
            id="section"
            name="section"
            type="text"
            value={form.section}
            onChange={handleChange}
            disabled={loading}
            error={errors.section}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">Email</label>
          <Input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            disabled={loading}
            error={errors.email}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="phone">Phone</label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            disabled={loading}
            error={errors.phone}
            required
          />
        </div>
        <Stack direction="row" gap={3} className='justify-end space-x-3 items-center'>
          <Button type="submit" color="primary" loading={loading}>Save</Button>
          <Button type="button" variant="outlined" onClick={onCancel} disabled={loading}>Cancel</Button>
        </Stack>
      </Stack>
    </form>
  );
} 