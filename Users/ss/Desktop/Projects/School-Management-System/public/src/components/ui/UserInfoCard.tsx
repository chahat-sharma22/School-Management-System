import React from 'react';
import { User } from '@/lib/api/tryton';
import { User as UserIcon, Mail, Clock, Globe, CheckCircle, XCircle, LucideIcon } from 'lucide-react';
import Stack from './Stack';

interface UserInfoCardProps {
  user: User;
  showAvatar?: boolean;
  showId?: boolean;
  layout?: 'grid' | 'list';
  className?: string;
}

// Define the type for userFields
interface UserField {
  icon: LucideIcon;
  label: string;
  value: string;
  isCode?: boolean;
  isStatus?: boolean;
  statusColor?: 'green' | 'red';
}

const UserInfoCard: React.FC<UserInfoCardProps> = ({
  user,
  showAvatar = true,
  showId = true,
  layout = 'grid',
  className,
}) => {
  const userFields: UserField[] = [
    {
      icon: Mail,
      label: 'Email',
      value: user.email,
    },
    {
      icon: UserIcon,
      label: 'Login Username',
      value: user.login,
      isCode: true,
    },
    {
      icon: user.active ? CheckCircle : XCircle,
      label: 'Status',
      value: user.active ? 'Active' : 'Inactive',
      isStatus: true,
      statusColor: user.active ? 'green' : 'red',
    },
    {
      icon: Globe,
      label: 'Language',
      value: user.language?.toUpperCase() || 'EN',
    },
    {
      icon: Clock,
      label: 'Timezone',
      value: user.timezone || 'UTC',
    },
  ];

  const renderField = (field: UserField) => (
    <div key={field.label} className="flex items-center gap-3">
      <field.icon className="w-5 h-5 text-gray-400" />
      <div>
        <p className="text-sm font-medium text-gray-500">{field.label}</p>
        {field.isCode ? (
          <p className="font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded text-sm">
            {field.value}
          </p>
        ) : field.isStatus ? (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            field.statusColor === 'green' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {field.value}
          </span>
        ) : (
          <p className="text-gray-900">{field.value}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className={className}>
      {/* User Header */}
      {showAvatar && (
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <UserIcon className="w-6 h-6 text-blue-800" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
            {showId && <p className="text-gray-500">User ID: {user.id}</p>}
          </div>
        </div>
      )}

      {/* User Fields */}
      {layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {userFields.map(renderField)}
        </div>
      ) : (
        <Stack direction="col" gap={4}>
          {userFields.map(renderField)}
        </Stack>
      )}
    </div>
  );
};

export default UserInfoCard; 