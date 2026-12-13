import React, { useState } from 'react';
import Button from '../ui/Button';
import { Input } from '../ui/Input';
import Stack from '../ui/Stack';

export type LibraryFormValues = {
  title: string;
  author: string;
  category: string;
  isbn: string;
  status: 'available' | 'issued' | 'reserved' | 'lost';
  location: string;
  description?: string;
};

interface LibraryFormProps {
  library?: LibraryFormValues;
  onSubmit: (values: LibraryFormValues) => void;
  onCancel: () => void;
  loading?: boolean;
}

const statusOptions = [
  { value: 'available', label: 'Available' },
  { value: 'issued', label: 'Issued' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'lost', label: 'Lost' },
];

const LibraryForm: React.FC<LibraryFormProps> = ({ library, onSubmit, onCancel, loading }) => {
  const [form, setForm] = useState<LibraryFormValues>(
    library || { title: '', author: '', category: '', isbn: '', status: 'available', location: '', description: '' }
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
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
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="title">Title</label>
          <Input
            id="title"
            name="title"
            type="text"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="author">Author</label>
          <Input
            id="author"
            name="author"
            type="text"
            value={form.author}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="category">Category</label>
          <Input
            id="category"
            name="category"
            type="text"
            value={form.category}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="isbn">ISBN</label>
          <Input
            id="isbn"
            name="isbn"
            type="text"
            value={form.isbn}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="status">Status</label>
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            required
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2"
            rows={2}
          />
        </div>
        <Stack direction="row" gap={3} className='justify-end space-x-3 items-center'>
          <Button type="submit" color="primary" loading={loading}>Save</Button>
          <Button type="button" variant="outlined" onClick={onCancel} disabled={loading}>Cancel</Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default LibraryForm; 