import React, { useState } from 'react';
import Button from '../ui/Button';
import { Input } from '../ui/Input';
import Stack from '../ui/Stack';

export type HostelFormValues = {
  name: string;
  location: string;
  capacity: number;
  warden: string;
  description?: string;
};

interface HostelFormProps {
  hostel?: HostelFormValues;
  onSubmit: (values: HostelFormValues) => void;
  onCancel: () => void;
  loading?: boolean;
}

const HostelForm: React.FC<HostelFormProps> = ({ hostel, onSubmit, onCancel, loading }) => {
  const [form, setForm] = useState<HostelFormValues>(
    hostel || { name: '', location: '', capacity: 0, warden: '', description: '' }
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Stack direction="col" gap={4}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="name">Hostel Name</label>
          <Input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="location">Location</label>
          <Input
            id="location"
            name="location"
            type="text"
            value={form.location}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="capacity">Capacity</label>
          <Input
            id="capacity"
            name="capacity"
            type="number"
            value={form.capacity}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="warden">Warden</label>
          <Input
            id="warden"
            name="warden"
            type="text"
            value={form.warden}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            rows={2}
          />
        </div>
         <Stack direction="row" gap={4} className="justify-end pt-4 items-center space-x-3">
          <Button type="submit" color="primary" loading={loading}>Save</Button>
          <Button type="button" variant="outlined" onClick={onCancel} disabled={loading}>Cancel</Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default HostelForm; 