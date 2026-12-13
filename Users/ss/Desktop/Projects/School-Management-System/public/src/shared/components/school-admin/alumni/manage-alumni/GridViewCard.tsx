// "use client";

// import React from "react";
// import { RiEdit2Fill, RiDeleteBin5Fill, RiAddFill, RiPhoneFill, RiMailFill, RiMapPinFill } from "react-icons/ri";
// import { Person } from "@mui/icons-material";
// import type { AlumniStudent } from "@/shared/services/alumni";

// interface GridViewCardProps {
//   alumni: AlumniStudent;
//   onEdit: (alumni: AlumniStudent) => void;
//   onDelete: (alumniId: number) => void;
//   onAdd: (alumni: AlumniStudent) => void;
// }

// export default function GridViewCard({
//   alumni,
//   onEdit,
//   onDelete,
//   onAdd
// }: GridViewCardProps) {
//   // Format class info as "Class Name (Section Name)" using the new field names
//   const classInfo = alumni.pass_out_class_name && alumni.pass_out_section_name 
//     ? `${alumni.pass_out_class_name} (${alumni.pass_out_section_name})`
//     : alumni.class_section || alumni.pass_out_class_name || "—";

//   // Format date of birth
//   const formatDateOfBirth = (dateStr: string) => {
//     if (!dateStr) return "—";
//     const date = new Date(dateStr);
//     return isNaN(date.getTime()) ? dateStr : date.toLocaleDateString("en-GB");
//   };

//   return (
//     <div className="bg-white border border-gray-200 rounded-md p-6 hover:shadow-md">
//       {/* Profile Picture and Details Section */}
//       <div className="flex flex-col sm:flex-row gap-4 mb-4">
//         {/* Profile Picture - 10% on desktop, full width on mobile */}
//         <div className="w-full sm:w-[20%] flex justify-center sm:justify-start">
//           <div className="w-24 h-24 rounded-sm overflow-hidden bg-blue-300 flex items-center justify-center flex-shrink-0">
//             {alumni.photo_url && alumni.photo_url.trim() !== "" ? (
//               <img
//                 src={alumni.photo_url}
//                 alt={alumni.student_name}
//                 className="w-full h-full object-cover"
//               />
//             ) : (
//               <Person fontSize="large" className="text-white" />
//             )}
//           </div>
//         </div>

//         {/* Details Section - 90% on desktop, full width on mobile */}
//         <div className="w-full sm:w-[80%]">
//           {/* Student Name */}
//           <div className="mb-2">
//             <h3 className="text-lg font-semibold text-[#003DBB] truncate">
//               {alumni.student_name || "Unknown"}
//             </h3>
//           </div>

//           {/* Details in Two Columns on desktop, single column on mobile */}
//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             {/* Left Column */}
//             <div className="space-y-1">
//               <div>
//                 <span className="text-sm text-gray-500">Class:</span>
//                 <p className="text-sm font-medium text-gray-800">{classInfo}</p>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Admission No:</span>
//                 <p className="text-sm font-medium text-gray-800">{alumni.admission_no || "—"}</p>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Date Of Birth:</span>
//                 <p className="text-sm font-medium text-gray-800">
//                   {formatDateOfBirth(alumni.date_of_birth || "")}
//                 </p>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Gender:</span>
//                 <p className="text-sm font-medium text-gray-800 capitalize">
//                   {alumni.gender || "—"}
//                 </p>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">National Identification Number:</span>
//                 <p className="text-sm font-medium text-gray-800">{alumni.national_id_number || "—"}</p>
//               </div>
//             </div>

//             {/* Right Column */}
//             <div className="space-y-2">
//               <div>
//                 <span className="text-sm text-gray-500">Current Phone:</span>
//                 <div className="flex items-center gap-2">
//                   {alumni.current_phone ? (
//                     <p className="text-sm font-medium text-gray-800">{alumni.current_phone}</p>
//                   ) : (
//                     <div className="flex items-center gap-1">
//                       <span className="text-gray-400">_</span>
//                       <RiPhoneFill size={14} className="text-gray-400" />
//                     </div>
//                   )}
//                 </div>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Current Email:</span>
//                 <div className="flex items-center gap-2">
//                   {alumni.current_email ? (
//                     <p className="text-sm font-medium text-gray-800 truncate">{alumni.current_email}</p>
//                   ) : (
//                     <div className="flex items-center gap-1">
//                       <span className="text-gray-400">_</span>
//                       <RiMailFill size={14} className="text-gray-400" />
//                     </div>
//                   )}
//                 </div>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Current Address:</span>
//                 <div className="flex items-center gap-2">
//                   {alumni.address ? (
//                     <p className="text-sm font-medium text-gray-800 line-clamp-2">{alumni.address}</p>
//                   ) : (
//                     <div className="flex items-center gap-1">
//                       <span className="text-gray-400">_</span>
//                       <RiMapPinFill size={14} className="text-gray-400" />
//                     </div>
//                   )}
//                 </div>
//               </div>
//               <div>
//                 <span className="text-sm text-gray-500">Occupation:</span>
//                 <p className="text-sm font-medium text-gray-800">{alumni.occupation || "—"}</p>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>


//       {/* Action Buttons */}
//       <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
//         {alumni.is_alumni ? (
//           <>
//             <button
//               onClick={() => onEdit(alumni)}
//               className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-[#003DBB] hover:bg-blue-50 rounded-md transition-colors"
//               title="Edit Alumni"
//             >
//               <RiEdit2Fill size={16} />
//               Edit
//             </button>
//             <button
//               onClick={() => alumni.alumni_id && onDelete(alumni.alumni_id)}
//               className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
//               title="Delete Alumni"
//             >
//               <RiDeleteBin5Fill size={16} />
//               Delete
//             </button>
//           </>
//         ) : (
//           <button
//             onClick={() => onAdd(alumni)}
//             className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-[#003DBB] hover:bg-blue-50 rounded-md transition-colors"
//             title="Add Alumni Information"
//           >
//             <RiAddFill size={16} />
//             Add Info
//           </button>
//         )}
//       </div>
//     </div>
//   );
// }


"use client";

import React from "react";
import {
  RiEdit2Fill,
  RiDeleteBin5Fill,
  RiAddFill,
  RiPhoneFill,
  RiMailFill,
  RiMapPinFill
} from "react-icons/ri";
import { Person } from "@mui/icons-material";
import type { AlumniStudent } from "@/shared/services/alumni";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

interface GridViewCardProps {
  alumni: AlumniStudent;
  onEdit: (alumni: AlumniStudent) => void;
  onDelete: (alumniId: number) => void;
  onAdd: (alumni: AlumniStudent) => void;
}

export default function GridViewCard({
  alumni,
  onEdit,
  onDelete,
  onAdd
}: GridViewCardProps) {
  const classInfo = alumni.pass_out_class_name && alumni.pass_out_section_name
    ? `${alumni.pass_out_class_name} (${alumni.pass_out_section_name})`
    : alumni.class_section || alumni.pass_out_class_name || "—";

  const formatDateOfBirth = (dateStr: string) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? dateStr : date.toLocaleDateString("en-GB");
  };
  const actions = getModuleActions("Alumni", "Manage Alumni");

  return (
    <>
      {actions?.includes("VIEW") && (<div className="bg-white border border-gray-200 rounded-md p-6 mb-2 hover:shadow-md flex flex-col lg:max-h-56 md:max-h-56">
        {/* Profile Picture + Details */}
        <div className="flex flex-col sm:flex-row gap-4 flex-1 overflow-hidden">
          {/* Profile Picture */}
          <div className="w-full sm:w-[20%] flex justify-center sm:justify-start flex-shrink-0">
            <div className="w-24 h-24 rounded-sm overflow-hidden bg-blue-300 flex items-center justify-center">
              {alumni.photo_url && alumni.photo_url.trim() !== "" ? (
                <img
                  src={alumni.photo_url}
                  alt={alumni.student_name || "Alumni"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Person fontSize="large" className="text-white" />
              )}
            </div>
          </div>

          {/* Details (Scrollable) */}
          <div className="w-full sm:w-[80%] overflow-y-auto lg:pr-2 md:pr-2">
            <div className="mb-2">
              <h3 className="text-lg font-semibold text-[#003DBB] truncate">
                {alumni.student_name || "Unknown"}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
              {/* Left Column */}
              <div className="space-y-1">
                <div>
                  <span className="text-sm text-gray-800">Class: </span>
                  <p className="text-sm font-medium text-gray-500 inline">{classInfo}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Admission No: </span>
                  <p className="text-sm font-medium text-gray-500 inline">{alumni.admission_no || "—"}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Date Of Birth: </span>
                  <p className="text-sm font-medium text-gray-500 inline">
                    {formatDateOfBirth(alumni.date_of_birth || "")}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Gender: </span>
                  <p className="text-sm font-medium text-gray-500 capitalize inline">
                    {alumni.gender || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-800">National Identification Number: </span>
                  <p className="text-sm font-medium text-gray-500 inline">{alumni.national_id_number || "—"}</p>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-2">
                <div>
                  <span className="text-sm text-gray-800">Current Phone: </span>
                  <div className="flex items-center gap-2 inline">
                    {alumni.current_phone ? (
                      <p className="text-sm font-medium text-gray-500 inline">{alumni.current_phone}</p>
                    ) : (
                      <div className="flex items-center gap-1 inline">
                        <span className="text-gray-400 inline">_</span>
                        <RiPhoneFill size={14} className="text-gray-400 inline" />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Current Email: </span>
                  <div className="flex items-center gap-2 inline">
                    {alumni.current_email ? (
                      <p className="text-sm font-medium text-gray-500 truncate inline">{alumni.current_email}</p>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-400">_</span>
                        <RiMailFill size={14} className="text-gray-400" />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Current Address: </span>
                  <div className="flex items-center gap-2 inline">
                    {alumni.address ? (
                      <p className="text-sm font-medium text-gray-500 line-clamp-2 inline">{alumni.address}</p>
                    ) : (
                      <div className="flex items-center gap-1 inline">
                        <span className="text-gray-400">_</span>
                        <RiMapPinFill size={14} className="text-gray-400 inline" />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-sm text-gray-800">Occupation: </span>
                  <p className="text-sm font-medium text-gray-500 inline">{alumni.occupation || "—"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons (Sticky) */}
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 lg:sticky md:sticky lg:bottom-0 md:bottom-0 bg-white">
          {alumni.is_alumni ? (
            <>
              {actions?.includes("EDIT") && (
                <button
                  onClick={() => onEdit(alumni)}
                  className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-[#003DBB] hover:bg-blue-50 rounded-md transition-colors"
                  title="Edit Alumni"
                >
                  <RiEdit2Fill size={16} />
                  Edit
                </button>
              )}
              {actions?.includes("DELETE") && (
                <button
                  onClick={() => alumni.alumni_id && onDelete(alumni.alumni_id)}
                  className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  title="Delete Alumni"
                >
                  <RiDeleteBin5Fill size={16} />
                  Delete
                </button>
              )}
            </>
          ) : (
            <>
              {actions?.includes("ADD") && (
                <button
                  onClick={() => onAdd(alumni)}
                  className="flex items-center gap-1 px-2 py-1.5 text-sm text-gray-600 hover:text-[#003DBB] hover:bg-blue-50 rounded-md transition-colors"
                  title="Add Alumni Information"
                >
                  <RiAddFill size={16} />
                  Add Info
                </button>
              )}
            </>
          )}
        </div>
      </div>
      )}
    </>
  );
}
