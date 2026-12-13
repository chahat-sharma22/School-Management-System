"use client";

import React, { useState} from 'react';
import { FormField } from './FormField';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Stack from '@/components/ui/Stack';
import { User } from '@/lib/api/tryton';

interface UserFormProps {
  user?: User;
  onSubmit: (userData: Omit<User, 'id'>) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

const UserForm: React.FC<UserFormProps> = ({
  user,
  onSubmit,
  onCancel,
  loading = false,
}) => {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    login: user?.login || '',
    active: user?.active ?? true,
    language: user?.language || 'en',
    timezone: user?.timezone || 'UTC',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.login.trim()) {
      newErrors.login = 'Login is required';
    } else if (formData.login.length < 3) {
      newErrors.login = 'Login must be at least 3 characters long';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-screen-2xl w-full">
      <Stack direction="col" gap={6}>
        <FormField label="Full Name" required error={errors.name}>
          <Input
            placeholder="Enter full name"
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            className={errors.name ? 'border-red-500' : ''}
          />
        </FormField>

        <FormField label="Email" required error={errors.email}>
          <Input
            type="email"
            placeholder="Enter email address"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className={errors.email ? 'border-red-500' : ''}
          />
        </FormField>

        <FormField label="Login Username" required error={errors.login}>
          <Input
            placeholder="Enter login username"
            value={formData.login}
            onChange={(e) => handleInputChange('login', e.target.value)}
            className={errors.login ? 'border-red-500' : ''}
          />
        </FormField>

        <FormField label="Language">
          <select
            value={formData.language}
            onChange={(e) => handleInputChange('language', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2  focus:ring-blue-500 focus:border-transparent"
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="it">Italian</option>
            <option value="pt">Portuguese</option>
          </select>
        </FormField>

        <FormField label="Timezone">
          <select
            value={formData.timezone}
            onChange={(e) => handleInputChange('timezone', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">Eastern Time</option>
            <option value="America/Chicago">Central Time</option>
            <option value="America/Denver">Mountain Time</option>
            <option value="America/Los_Angeles">Pacific Time</option>
            <option value="Europe/London">London</option>
            <option value="Europe/Paris">Paris</option>
            <option value="Asia/Tokyo">Tokyo</option>
          </select>
        </FormField>

        <FormField label="Status">
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={formData.active}
              onChange={(e) => handleInputChange('active', e.target.checked)}
              className="rounded border-gray-300 text-[#0030a3]focus:ring-[#0030a3]"
            />
            <span className="text-sm text-gray-700">Active</span>
          </label>
        </FormField>

        <Stack direction="row" gap={6} className="justify-end pt-4 space-x-2 items-center ">
          <Button
            type="button"
            variant="outlined"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={loading}
            disabled={loading}
          >
            {user ? 'Update User' : 'Create User'}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default UserForm; 