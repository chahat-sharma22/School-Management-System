'use client';

import { useState } from 'react';
import { Copy, X } from 'lucide-react';

interface LoginCredential {
  userType: string;
  username: string;
  password: string;
}

interface LoginDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  credentials: LoginCredential[];
  loginUrl: string;
}

export default function LoginDetailsDialog({
  isOpen,
  onClose,
  name,
  credentials,
  loginUrl,
}: LoginDetailsDialogProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-auto mb-40">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-2xl font-semibold text-gray-800">Login Details</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Name */}
          <h3 className="text-center text-xl font-semibold text-gray-800">
            {name}
          </h3>

          {/* Credentials Table */}
          <div className=" overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left p-3 font-semibold text-gray-700">
                    User Type
                  </th>
                  <th className="text-left p-3 font-semibold text-gray-700">
                    Username
                  </th>
                  <th className="text-left p-3 font-semibold text-gray-700">
                    Password
                  </th>
                </tr>
              </thead>
              <tbody>
                {credentials.map((cred, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="p-3 text-gray-700">{cred.userType}</td>
                    <td className="p-3 text-gray-700">
                      <div className="flex items-center gap-2">
                        <span>{cred.username}</span>
                        <button
                          onClick={() =>
                            copyToClipboard(
                              cred.username,
                              `username-${index}`
                            )
                          }
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                          title="Copy username"
                        >
                          <Copy
                            size={16}
                            className={
                              copiedField === `username-${index}`
                                ? 'text-green-600'
                                : 'text-gray-500'
                            }
                          />
                        </button>
                      </div>
                    </td>
                    <td className="p-3 text-gray-700">
                      <div className="flex items-center gap-2">
                        <span>{cred.password}</span>
                        <button
                          onClick={() =>
                            copyToClipboard(
                              cred.password,
                              `password-${index}`
                            )
                          }
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                          title="Copy password"
                        >
                          <Copy
                            size={16}
                            className={
                              copiedField === `password-${index}`
                                ? 'text-green-600'
                                : 'text-gray-500'
                            }
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Login URL */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">Login URL:</p>
            <div className="flex items-center gap-2">
              <a
                href={loginUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-600 hover:underline break-all flex-1"
              >
                {loginUrl}
              </a>
              <button
                onClick={() => copyToClipboard(loginUrl, 'url')}
                className="p-1 hover:bg-gray-200 rounded transition-colors flex-shrink-0"
                title="Copy URL"
              >
                <Copy
                  size={16}
                  className={
                    copiedField === 'url' ? 'text-green-600' : 'text-gray-500'
                  }
                />
              </button>
            </div>
          </div>

          {/* Close Button */}
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-blue-800 hover:bg-blue-900 text-white rounded-lg transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}