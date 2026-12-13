"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Card from "@/components/ui/Card";
import ViewModeWrapper from "@/components/ui/ViewModeWrapper";
import { isViewMode,  getCurrentRole } from "@/lib/utils";
// import { slugify } from "@/lib/utils";

// Add slugify function
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')               // Trim - from start of text
    .replace(/-+$/, '');              // Trim - from end of text
}

export default function BusinessAcademicsPage() {
  const params = useParams();
  const [businessName, setBusinessName] = useState<string>("");
  const [classes] = useState([
    { id: 1, name: "Class 1A", teacher: "John Doe", students: 25 },
    { id: 2, name: "Class 2B", teacher: "Jane Smith", students: 28 },
    { id: 3, name: "Class 3A", teacher: "Mike Johnson", students: 22 },
  ]);

  useEffect(() => {
    if (params.business) {
      const name = String(params.business).replace(/-/g, ' ');
      setBusinessName(name);
    }
  }, [params.business]);

  const viewMode = isViewMode();
  const currentRole = getCurrentRole();
  const isSchoolAdmin = currentRole === "school_admin";

  const handleView = (businessName: string) => {
    const businessSlug = slugify(businessName);
    // Open the real school admin dashboard route, not the nested one
    window.open(`/dashboard?business=${businessSlug}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          {businessName} - Academics
        </h1>
        <div className="flex gap-2">
          {isSchoolAdmin && (
            <button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-800">
              Add Class
            </button>
          )}
          <button className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">
            Export Data
          </button>
        </div>
      </div>

      <ViewModeWrapper>
        <Card title="Classes" className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Classes</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Class Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Teacher
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Students
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {classes.map((cls) => (
                  <tr key={cls.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {cls.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {cls.teacher}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {cls.students}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button 
                          className="text-blue-800 hover:text-blue-900"
                          disabled={viewMode}
                          onClick={() => handleView(businessName)}
                        >
                          View
                        </button>
                        {isSchoolAdmin && (
                          <>
                            <button 
                              className="text-green-600 hover:text-green-900"
                            >
                              Edit
                            </button>
                            <button 
                              className="text-red-600 hover:text-red-900"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </ViewModeWrapper>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ViewModeWrapper>
          <Card title="Subjects" className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subjects</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">Mathematics</span>
                <span className="text-xs text-gray-500">5 teachers</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">Science</span>
                <span className="text-xs text-gray-500">4 teachers</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">English</span>
                <span className="text-xs text-gray-500">3 teachers</span>
              </div>
            </div>
          </Card>
        </ViewModeWrapper>

        <ViewModeWrapper>
          <Card title="Teachers" className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Teachers</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">John Doe</span>
                <span className="text-xs text-gray-500">Math</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">Jane Smith</span>
                <span className="text-xs text-gray-500">Science</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">Mike Johnson</span>
                <span className="text-xs text-gray-500">English</span>
              </div>
            </div>
          </Card>
        </ViewModeWrapper>

        <ViewModeWrapper>
          <Card title="Statistics" className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
            <div className="space-y-3">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-800">15</div>
                <div className="text-sm text-gray-500">Total Classes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">45</div>
                <div className="text-sm text-gray-500">Total Teachers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">1,250</div>
                <div className="text-sm text-gray-500">Total Students</div>
              </div>
            </div>
          </Card>
        </ViewModeWrapper>
      </div>
    </div>
  );
} 