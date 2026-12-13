import { ReactNode } from 'react';

interface SchoolAdminLayoutProps {
  children: ReactNode;
}

export default function SchoolAdminLayout({ children }: SchoolAdminLayoutProps) {
  return (
    <div className="school-admin-layout">
      {children}
    </div>
  );
} 