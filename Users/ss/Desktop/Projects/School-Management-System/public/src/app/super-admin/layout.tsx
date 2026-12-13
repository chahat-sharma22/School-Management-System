import { ReactNode } from 'react';

interface SuperAdminLayoutProps {
  children: ReactNode;
}

export default function SuperAdminLayout({ children }: SuperAdminLayoutProps) {
  return (
    <div className="super-admin-layout">
      {children}
    </div>
  );
} 