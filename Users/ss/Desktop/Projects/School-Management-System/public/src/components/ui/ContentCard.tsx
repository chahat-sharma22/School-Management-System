import React from 'react';
import { cn } from '@/lib/utils';

interface ContentCardProps {
  children?: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
  padding?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const ContentCard: React.FC<ContentCardProps> = ({
  children,
  className,
  title,
  description,
  padding = 'md',
  loading = false,
}) => {
  const paddingClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  if (loading) {
    return (
      <div className={cn(
        'bg-white rounded-lg shadow-sm border border-gray-200',
        paddingClasses[padding],
        className
      )}>
        <div className="animate-pulse">
          {title && <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>}
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      'bg-white rounded-lg shadow-sm border border-gray-200',
      paddingClasses[padding],
      className
    )}>
      {(title || description) && (
        <div className="mb-6">
          {title && (
            <h2 className="text-lg font-medium text-gray-900 mb-2">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-sm text-gray-500">
              {description}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export default ContentCard; 