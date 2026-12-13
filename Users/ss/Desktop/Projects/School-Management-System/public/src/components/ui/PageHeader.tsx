import React from "react";

interface PageHeaderProps {
  title: string;
  breadcrumb?: React.ReactNode;
  rightContent?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, breadcrumb, rightContent }) => (
  <div className="flex justify-between items-center mb-6">
    <div>
      <h1 className="text-2xl font-bold">
        {breadcrumb ? (
          <span>{breadcrumb}</span>
        ) : (
          title
        )}
      </h1>
    </div>
    {rightContent && <div>{rightContent}</div>}
  </div>
);

export default PageHeader; 