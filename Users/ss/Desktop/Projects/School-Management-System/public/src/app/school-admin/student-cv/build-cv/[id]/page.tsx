/* eslint-disable @typescript-eslint/explicit-function-return-type */
// src/app/school-admin/student-cv/build-cv/[id]/page.tsx

import StudentDetailCard from "./StudentDetailCard";
import ResumeDetails from "./ResumeDetails";

// Define the params as a Promise
type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCV({ params }: PageProps) {
  // Await the params to get the values
  const { id } = await params;
  const studentId = parseInt(id, 10);

  return (
    <div className="flex flex-col lg:flex-row min-w-full gap-4">
      <div className="lg:w-4/12 bg-gray-100">
        <StudentDetailCard studentId={studentId} />
      </div>
      <div className="lg:w-8/12">
        <ResumeDetails student_id={studentId} />
      </div>
    </div>
  );
}