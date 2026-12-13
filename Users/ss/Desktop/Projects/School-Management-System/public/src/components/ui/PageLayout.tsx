'use client';

import { ReactNode, useState } from 'react';
import { useRouter } from 'next/navigation';
import CommonTable from './CommonTable';
import Button from './Button';
import Spinner from './Spinner';
import Flex from './Flex';

export type PageColumn<T> = {
  label: string | React.ReactNode;
  render: (item: T) => React.ReactNode;
  className?: string;
};

interface PageLayoutProps<T extends { id: string | number }> {
  title: string;
  data: T[];
  columns: PageColumn<T>[];
  filters?: ReactNode;
  addLink?: string;
  ListIcon?: ReactNode;
  loading?: boolean;
  children?: ReactNode;
}

export default function PageLayout<T extends { id: string | number }>({
  title,
  data,
  columns,
  filters,
  addLink,
  ListIcon,
  loading = false,
  children,
}: PageLayoutProps<T>) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const tableColumns = columns.map((col) => ({
    header: col.label,
    accessor: col.label?.toString() || '',
    cell: (value: unknown, row: T) => col.render(row),
    className: col.className,
  }));


  const tableData = data.map((item) => {
    const row: Record<string, unknown> = {};
    columns.forEach((col) => {
      row[col.label?.toString() || ''] = col.render(item);
    });
    return { ...item, ...row };
  });

  return (
    <div className=" min-h-screen ">
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
          <Spinner size={40} />
        </div>
      )}
      <div className="w-full bg-white rounded-xl mx-auto p-3 md:p-4">
        <Flex justify="between" align="center" className="mb-4">
          <Flex align="center" gap={2}>
            {ListIcon && <span className="mr-2">{ListIcon}</span>}
            <h1 className="text-lg font-semibold text-black">{title}</h1>
          </Flex>
          {addLink && (
            <Button
              onClick={() => router.push(addLink)}
              className="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-800"
            >
              Add New
            </Button>
          )}
        </Flex>
        {filters && <div className="mb-4">{filters}</div>}
        <div className="max-w-full">
          {data.length === 0 ? (
            <div className="text-center text-gray-500 py-8 md:py-12">
              <p className="text-base md:text-lg font-medium">No Data Found</p>
              <p className="text-xs md:text-sm mt-1">
                Try adjusting your filters or search.
              </p>
            </div>
          ) : (
            <CommonTable
              columns={tableColumns}
              data={tableData}
              currentPage={page}
              pageSize={itemsPerPage}
              totalItems={data.length}
              onPageChange={setPage}
            />
          )}
        </div>
        {children}
      </div>
    </div>
  );
} 