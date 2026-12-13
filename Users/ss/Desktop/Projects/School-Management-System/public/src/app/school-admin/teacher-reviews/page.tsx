"use client"

import { useState, useMemo, useEffect, useRef, useCallback } from "react"
import { ChevronDown, Plus, X } from "lucide-react"
import { Input } from "@/components/ui/Input"
import { MdRateReview } from 'react-icons/md'; // Assuming an icon for reviews; adjust as needed
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import CustomTable, { Column } from "@/shared/core/CustomTable";
import { useTeacherReviews, type TeacherReviewEntry } from '@/shared/services/teacher-reviews/page'; // Adjust path as needed
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";
import ExportMenu from "@/components/ui/ExportMenu";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface ClassSession {
  subject: string
  subjectCode: string
  subjectId: number
  time: string
  roomNo: string
}

interface Teacher {
  id: string
  name: string
  code: number
  subjectCode: string
  staffid: number
  badge: string
  email: string
  phone: string
  rating: number
  hasRated: boolean
  comment: string
  classes: ClassSession[]
}

export default function TeachersReviews() {
  const { reviewData, loading, error, refetch, createReview } = useTeacherReviews();
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [sortConfig, setSortConfig] = useState<{ key: keyof Teacher | "subject" | "time" | "roomNo" | "rating"; direction: "asc" | "desc" } | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null)
  const [tempRating, setTempRating] = useState(0)
  const [tempComment, setTempComment] = useState('')
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const tableRef = useRef<HTMLDivElement>(null);

  // Group reviewData into Teacher structure
  const groupByStaff = useMemo((): Teacher[] => {
    const staffInfoMap = new Map<number, {
      name: string,
      code: number,
      subjectCode: string,
      staffid: number,
      badge: string,
      email: string,
      phone: string,
      comment: string,
    }>()
    const classesMap = new Map<number, ClassSession[]>()
    const ratingsMap = new Map<number, number[]>()

    reviewData.forEach((entry: TeacherReviewEntry) => {
      const key = entry.staffId
      const capitalizedDay = entry.day.charAt(0).toUpperCase() + entry.day.slice(1)
      const timeStr = `${capitalizedDay} (${entry.timeFrom} To ${entry.timeTo})`
      const session: ClassSession = {
        subject: entry.subject.toString(),
        subjectCode: entry.subjectCode,
        subjectId: entry.subjectId,
        time: timeStr,
        roomNo: entry.roomNo,
      }

      // Initialize staff info if not present
      if (!staffInfoMap.has(key)) {
        staffInfoMap.set(key, {
          name: entry.staffName,
          code: Number(entry.staffId),
          subjectCode: entry.subjectCode,
          staffid: Number(entry.staff),
          badge: entry.staffRole,
          email: entry.staffEmail,
          phone: entry.staffPhone,
          comment: '',
        })
      }

      // Update comment if empty
      const currentInfo = staffInfoMap.get(key)!
      if (entry.reviewComment && !currentInfo.comment) {
        currentInfo.comment = entry.reviewComment
      }

      // Add class session
      if (!classesMap.has(key)) {
        classesMap.set(key, [])
      }
      classesMap.get(key)!.push(session)

      // Collect all ratings for this staff
      if (!ratingsMap.has(key)) {
        ratingsMap.set(key, [])
      }
      ratingsMap.get(key)!.push(...entry.ratings)
    })

    return Array.from(staffInfoMap.entries()).map(([key, info]) => {
      const allRatings = ratingsMap.get(key) || []
      const avgRating = allRatings.length > 0 ? allRatings.reduce((sum, r) => sum + r, 0) / allRatings.length : 0
      const hasRated = allRatings.length > 0

      return {
        ...info,
        id: key.toString(),
        classes: classesMap.get(key) || [],
        rating: avgRating,
        hasRated,
      }
    })
  }, [reviewData])

  useEffect(() => {
    setTeachers(groupByStaff)
  }, [groupByStaff])

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [searchTerm]);

  const openModal = (teacher: Teacher) => {
    setSelectedTeacher(teacher)
    setTempRating(Math.round(teacher.rating)) // Round to nearest integer for stars
    setTempComment(teacher.comment)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedTeacher(null)
  }

  const saveRating = async () => {
    if (!selectedTeacher || tempRating === 0 || !tempComment.trim()) {
      alert('Please provide a rating and comment.');
      return;
    }

    const studentId = Number(localStorage.getItem('studentId') || 0);
    if (!studentId) {
      alert('Student ID not found. Please ensure student ID is set in localStorage.');
      return;
    }

    const reviews = selectedTeacher.classes.map(cls => ({
      student: studentId,
      staff: Number(selectedTeacher.staffid),
      subject: cls.subjectId,
      rating: tempRating,
      comment: tempComment
    }));

    const result = await createReview(reviews);
    if (result.success) {
      closeModal();
      toast.custom((t) => (
        <Toast
          type="success"
          message="Rating saved successfully"
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } else {
      console.error('Failed to save rating. Please try again.');
    }
  }

  const filteredData = useMemo(() => {
    return teachers.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.phone.includes(searchTerm),
    )
  }, [searchTerm, teachers])

  const sortedData = useMemo(() => {
    let data = [...filteredData]
    if (sortConfig) {
      data.sort((a, b) => {
        let aVal: string | number = ""
        let bVal: string | number = ""
        const key = sortConfig.key

        if (key === "subject") {
          aVal = a.classes[0]?.subject || ""
          bVal = b.classes[0]?.subject || ""
        } else if (key === "subjectCode") {
          aVal = a.classes[0]?.subjectCode || ""
          bVal = b.classes[0]?.subjectCode || ""
        } else if (key === "time") {
          aVal = a.classes[0]?.time || ""
          bVal = b.classes[0]?.time || ""
        } else if (key === "roomNo") {
          aVal = a.classes[0]?.roomNo || ""
          bVal = b.classes[0]?.roomNo || ""
        } else if (key === "rating") {
          aVal = a.rating
          bVal = b.rating
        } else {
          aVal = a[key as keyof Teacher] as string | number ?? ""
          bVal = b[key as keyof Teacher] as string | number ?? ""
        }

        if (typeof aVal === "number" && typeof bVal === "number") {
          return sortConfig.direction === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
        }

        const strA = String(aVal).toLowerCase()
        const strB = String(bVal).toLowerCase()
        return sortConfig.direction === "asc"
          ? strA.localeCompare(strB)
          : strB.localeCompare(strA)
      })
    }
    return data
  }, [filteredData, sortConfig])

  // Pagination logic
  const totalPages = Math.ceil(sortedData.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = sortedData.slice(startIndex, endIndex);

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const handleSort = useCallback((config: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(config as { key: keyof Teacher | "subject" | "subjectCode" | "time" | "roomNo" | "rating"; direction: "asc" | "desc" });
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const renderStars = (rating: number) => {
    return (
      <span className="text-yellow-500 text-lg">
        {'★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating))}
      </span>
    )
  }


  const renderClassList = (classes: ClassSession[], field: keyof ClassSession) => {
    if (!classes.length) return '-'
    return classes.map((cls, idx) => (
      <div key={idx} className="mb-1 last:mb-0 text-slate-700 text-xs font-medium">
        {cls[field]}
      </div>
    ))
  }

  const columns = useMemo((): Column<Teacher>[] => [
    {
      header: "Teacher Name",
      accessor: 'name' as const,
      width: "12%",
      minWidth: "150px",
      sortable: true,
      align: "left" as const,
      cell: (_, row) => (
        <div className="text-sm">
          <div className="flex items-center gap-3">
            <div>
              <div className="font-medium text-slate-800 text-xs leading-tight">
                {row.name} ({row.code})
              </div>
              <span className="inline-block mt-1 px-1 bg-[#4E99AD] text-white text-xs rounded">
                {row.badge}
              </span>
            </div>
          </div>
        </div>
      )
    },
    {
      header: "Subject",
      accessor: "subject" as const,
      width: "12%",
      minWidth: "120px",
      sortable: true,
      align: "left" as const,
      cell: (_, row) => {
        if (!row.classes.length) return <div className="text-sm">-</div>;
        return <div className="text-sm">{row.classes.map((cls, idx) => (
          <div key={idx} className="mb-1 last:mb-0 text-slate-700 text-xs font-medium">
            {cls.subject} ({cls.subjectCode})
          </div>
        ))}</div>
      }
    },
    {
      header: "Time",
      accessor: "time" as const,
      width: "18%",
      minWidth: "150px",
      sortable: true,
      align: "left" as const,
      cell: (_, row) => <div className="text-sm">{renderClassList(row.classes, 'time')}</div>
    },
    {
      header: "Room No.",
      accessor: "roomNo" as const,
      width: "9%",
      minWidth: "80px",
      sortable: true,
      align: "left" as const,
      cell: (_, row) => <div className="text-sm">{renderClassList(row.classes, 'roomNo')}</div>
    },
    {
      header: "Email",
      accessor: 'email' as const,
      width: "12%",
      minWidth: "120px",
      sortable: true,
      align: "left" as const,
      cell: (value) => <div className="text-sm text-slate-700 font-medium">{value}</div>
    },
    {
      header: "Phone",
      accessor: 'phone' as const,
      width: "9%",
      minWidth: "100px",
      sortable: true,
      align: "left" as const,
      cell: (value) => <div className="text-sm text-slate-700 font-medium">{value}</div>
    },
    {
      header: "My Rating",
      accessor: 'rating' as const,
      width: "10%",
      minWidth: "80px",
      sortable: true,
      align: "left" as const,
      cell: (value) => (
        <div className="text-sm text-amber-500 font-medium">{renderStars(value)}</div>
      )
    },
    {
      header: "Comment",
      accessor: 'comment' as const,
      width: "7%",
      minWidth: "100px",
      sortable: true,
      align: "left" as const,
      cell: (value) => <div className="text-sm text-slate-700 font-medium">{value}</div>
    },
    {
      header: "Rate",
      accessor: "name" as const,
      width: "6%",
      minWidth: "60px",
      align: "center" as const,
      cell: (_, row) => (
        !row.hasRated ? (
          <button
            onClick={() => openModal(row)}
            className="p-2 text-[#4E99AD] hover:bg-[#4E99AD]/10 rounded-full transition-colors"
            title="Rate Teacher"
          >
            <Plus className="w-4 h-4" />
          </button>
        ) : <div className="text-sm">-</div>
      ),
    }
  ], [renderStars]); // Dependencies if needed

  const copyToClipboard = () => {
    const text = sortedData.map(teacher => `
Teacher: ${teacher.name} (${teacher.code}) - ${teacher.badge}
Email: ${teacher.email}
Phone: ${teacher.phone}
Rating: ${renderStars(teacher.rating)}
Comment: ${teacher.comment}
Subjects: ${teacher.classes.map(c => `${c.subject} (${c.subjectCode})`).join('; ')}
Times: ${teacher.classes.map(c => c.time).join('; ')}
Rooms: ${teacher.classes.map(c => c.roomNo).join('; ')}
---`).join('\n\n');
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  }

  const downloadCSV = () => {
    const headers = ['Teacher Name', 'Subject', 'Time', 'Room No.', 'Email', 'Phone', 'Rating', 'Comment'];
    const flattenedData = sortedData.flatMap(teacher =>
      teacher.classes.map(cls => [
        `${teacher.name} (${teacher.code}) - ${teacher.badge}`,
        `${cls.subject} (${cls.subjectCode})`,
        cls.time,
        cls.roomNo,
        teacher.email,
        teacher.phone,
        teacher.rating,
        teacher.comment
      ])
    );
    const rows = flattenedData;
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teachers-reviews-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  const downloadExcel = () => {
    const headers = ['Teacher Name', 'Subject', 'Time', 'Room No.', 'Email', 'Phone', 'Rating', 'Comment'];
    const flattenedData = sortedData.flatMap(teacher =>
      teacher.classes.map(cls => [
        `${teacher.name} (${teacher.code}) - ${teacher.badge}`,
        `${cls.subject} (${cls.subjectCode})`,
        cls.time,
        cls.roomNo,
        teacher.email,
        teacher.phone,
        teacher.rating,
        teacher.comment
      ])
    );
    const rows = flattenedData;
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teachers-reviews-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  const downloadPDF = () => {
    try {
      const doc = new jsPDF('l', 'mm', 'a4');

      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text('Teachers Reviews', 14, 15);

      const headers: string[] = ['Teacher Name', 'Subject', 'Time', 'Room No.', 'Email', 'Phone', 'My Rating', 'Comment'];
      const flattenedData = sortedData.flatMap(teacher =>
        teacher.classes.map(cls => ({
          name: `${teacher.name} (${teacher.code}) - ${teacher.badge}`,
          subject: `${cls.subject} (${cls.subjectCode})`,
          time: cls.time,
          roomNo: cls.roomNo,
          email: teacher.email,
          phone: teacher.phone,
          rating: renderStars(teacher.rating),
          comment: teacher.comment
        }))
      );
      const body: any[][] = flattenedData.map((row) => [
        row.name,
        row.subject,
        row.time,
        row.roomNo,
        row.email,
        row.phone,
        row.rating,
        row.comment
      ]);

      autoTable(doc, {
        head: [headers],
        body: body,
        startY: 25,
        theme: 'grid',
        styles: {
          fontSize: 8,
          cellPadding: 3,
          overflow: 'linebreak',
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
        },
        headStyles: {
          fillColor: [78, 153, 173],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 9,
          cellPadding: 4,
        },
        bodyStyles: {
          textColor: [40, 40, 40],
          fontSize: 8,
        },
        alternateRowStyles: {
          fillColor: [248, 248, 248],
        },
        margin: { top: 25, left: 14, right: 14 },
        tableWidth: 'auto',
      });

      doc.save(`teachers-reviews-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  }

  if (error) {
    return (
      <div className="mx-auto bg-white shadow-sm rounded-lg border border-slate-200 p-6">
        <div className="flex justify-center items-center py-8">
          <p className="text-red-600">{error}</p>
          <button onClick={refetch} className="ml-4 px-4 py-2 bg-[#4E99AD] text-white rounded hover:bg-[#4E99AD]/90">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const firstClass = selectedTeacher?.classes[0];
  const ampm = firstClass?.time.includes('AM') ? 'AM' : firstClass?.time.includes('PM') ? 'PM' : '';

  return (
    <>
      <style jsx global>{`
        .modal-content {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
        }
        .modal-header {
          padding: 16px;
          background: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
        }
        .modal-body {
          padding: 16px;
        }
        .modal-footer {
          padding: 16px;
          border-top: 1px solid #e5e7eb;
          text-align: right;
        }
        .star-rating {
          display: flex;
          gap: 4px;
          justify-content: flex-start;
        }
        .star {
          font-size: 16px;
          cursor: pointer;
          color: #e5e7eb;
        }
        .star.filled {
          color: #fbbf24;
        }
        .comment-input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 14px;
        }
        .save-btn {
          padding: 8px 16px;
          background: #6b7280;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
      `}</style>
      <Stack gap={6}>
        <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
          <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
            <div className="flex items-start flex-shrink-0">
              <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
                <MdRateReview size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">Teachers Reviews</h2>
                <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                  Review and rate your teachers
                </div>
              </div>
            </div>
            
            <div className="flex flex-1 justify-end items-end gap-4">
              <div className="w-full md:w-auto max-w-lg">
                <FormField>
                  <Input
                    type="text"
                    placeholder="Search by name, email, or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-10"
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end -ml-2">
              <ExportMenu
                model="school.teachers.reviews"
                userId={Number(localStorage.getItem('userId')) || 1}
                fields={[
                  "name",
                  "email",
                  "phone",
                  "rating",
                  "comment",
                ]}
                options={['csv', 'excel', 'pdf', 'print']}
                tableRef={tableRef}
              />
            </div>
          </Flex>

          <div className="p-4 overflow-x-auto">
            <div ref={tableRef} className="table-print-container">
              <CustomTable<Teacher>
                columns={columns}
                data={currentRecords}
                loading={loading}
                pagination={pagination}
                totalItems={sortedData.length}
                onPaginationChange={handlePaginationChange}
                onSort={handleSort}
                defaultSort={sortConfig || undefined}
                className="min-w-[800px] w-full"
                maxHeight="600px"
              />
            </div>
          </div>
        </section>

        {isModalOpen && (
          <div
            className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={closeModal}
          >
            <div
              className="bg-white rounded-xs w-full max-w-lg modal-content mb-55"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">Rate</h3>
                    {selectedTeacher && (
                      <p className="text-sm text-gray-700 mt-1">{selectedTeacher.name}</p>
                    )}
                  </div>
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {/* {firstClass && (
                  <p className="text-xs text-gray-500 mt-1">{firstClass.subject} ({firstClass.subjectCode}) ({firstClass.time}) {firstClass.roomNo}</p>
                )} */}
              </div>
              <div className="modal-body space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Rating *</label>
                  <div className="star-rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setTempRating(star)}
                        className={`star ${star <= tempRating ? 'filled' : ''}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-gray-700">Comment *</label>
                  <textarea
                    value={tempComment}
                    onChange={(e) => setTempComment(e.target.value)}
                    placeholder="Enter your comment..."
                    className="comment-input"
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  onClick={saveRating}
                  className="save-btn"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </Stack>
    </>
  )
}