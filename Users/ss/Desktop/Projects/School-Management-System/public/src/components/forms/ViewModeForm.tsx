"use client";

import { useState } from "react";
import Card  from "@/components/ui/Card";
import ViewModeWrapper from "@/components/ui/ViewModeWrapper";
import { isViewMode} from "@/lib/utils";

interface FormData {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export default function ViewModeForm() {
  const [formData, setFormData] = useState<FormData>({
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+1234567890",
    address: "123 Main St, City, State 12345"
  });

  const viewMode = isViewMode();
  // const canEditForm = canEdit();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (viewMode) return; // Prevent changes in view mode
    
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (viewMode) return; // Prevent submission in view mode
    
    console.log("Form submitted:", formData);
    // Handle form submission
  };

  return (
    <ViewModeWrapper>
      <Card title="View Details" className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          {viewMode ? "View Details" : "Edit Details"}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              disabled={viewMode}
              className={`w-full px-3 py-2 border rounded-md ${
                viewMode 
                  ? "bg-gray-100 text-gray-600 cursor-not-allowed" 
                  : "bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
              }`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              disabled={viewMode}
              className={`w-full px-3 py-2 border rounded-md ${
                viewMode 
                  ? "bg-gray-100 text-gray-600 cursor-not-allowed" 
                  : "bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
              }`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              disabled={viewMode}
              className={`w-full px-3 py-2 border rounded-md ${
                viewMode 
                  ? "bg-gray-100 text-gray-600 cursor-not-allowed" 
                  : "bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
              }`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              disabled={viewMode}
              rows={3}
              className={`w-full px-3 py-2 border rounded-md ${
                viewMode 
                  ? "bg-gray-100 text-gray-600 cursor-not-allowed" 
                  : "bg-white text-gray-900 focus:ring-2 focus:ring-blue-500"
              }`}
            />
          </div>

          <div className="flex gap-3 pt-4">
            {!viewMode && (
              <>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </>
            )}
            {viewMode && (
              <div className="text-sm text-gray-500 italic">
                This form is in view mode. No changes can be made.
              </div>
            )}
          </div>
        </form>
      </Card>
    </ViewModeWrapper>
  );
} 