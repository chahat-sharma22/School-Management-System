"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Stack from "@/components/ui/Stack";
import AlumniSearchCriteria from "@/shared/components/school-admin/alumni/manage-alumni/AlumniSearchCriteria";
import AlumniDataTable from "@/shared/components/school-admin/alumni/manage-alumni/AlumniDataTable";
import GridViewCard from "@/shared/components/school-admin/alumni/manage-alumni/GridViewCard";
import AlumniForm from "@/shared/components/school-admin/alumni/manage-alumni/AlumniForm";
import { Modal } from "@/components/ui/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { fetchAlumniByCriteria, fetchAlumniByAdmissionNumber, createAlumni, updateAlumni, deleteAlumni } from "@/shared/services/alumni";
import type { AlumniStudent, AlumniSearchCriteria as AlumniCriteria } from "@/shared/services/alumni";
import Toast from "@/components/ui/Toast";
import toast from "react-hot-toast";
import { debounce } from 'lodash';
import { RiGraduationCapFill, RiListCheck, RiLayoutGridLine } from "react-icons/ri";
import { CircularProgress, Typography, Button, Stack as MuiStack } from "@mui/material";

export default function ManageAlumniPage() {
  // Alumni data state
  const [alumniData, setAlumniData] = useState<AlumniStudent[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalEligible, setTotalEligible] = useState(0);
  const [totalAlumni, setTotalAlumni] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Pagination state
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  // Pagination helper function (same as CustomTable)
  const getPageNumbers = (): (number | string)[] => {
    const totalPages = Math.ceil(totalCount / pagination.limit);
    const maxPagesToShow = 5;
    const pages: (number | string)[] = [];
    const halfWindow = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, pagination.page - halfWindow);
    const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) pages.push("...");
      pages.push(totalPages);
    }

    return pages;
  };
  
  // Search criteria state
  const [currentCriteria, setCurrentCriteria] = useState<AlumniCriteria>({});
  const [currentAdmissionNumber, setCurrentAdmissionNumber] = useState<string>("");
  const [searchType, setSearchType] = useState<'criteria' | 'admission'>('criteria');
  
  // Table search state
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  const [showTable, setShowTable] = useState(false);
  
  // View mode state
  const [viewMode, setViewMode] = useState<'list' | 'details'>('list');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAlumni, setSelectedAlumni] = useState<AlumniStudent | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  // Delete confirmation modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [alumniToDelete, setAlumniToDelete] = useState<number | null>(null);
  
  // Refs for search queries
  const tableSearchQueryRef = useRef("");
  tableSearchQueryRef.current = tableSearchQuery;

  // Debounced table search effect
  useEffect(() => {
    const handleTableSearchChange = debounce(() => {
      if (showTable) {
        setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
      }
    }, 500);
    handleTableSearchChange();
    return (): void => {
      handleTableSearchChange.cancel();
    };
  }, [tableSearchQuery, showTable]);

  // Handle criteria-based search
  const handleCriteriaSearch = useCallback((criteria: AlumniCriteria) => {
    setCurrentCriteria(criteria);
    setCurrentAdmissionNumber("");
    setSearchType('criteria');
    setTableSearchQuery("");
    setPagination({ page: 1, limit: pagination.limit });
    setShowTable(true);
  }, [pagination.limit]);

  // Handle admission number search
  const handleAdmissionSearch = useCallback((admissionNumber: string) => {
    setCurrentAdmissionNumber(admissionNumber);
    setCurrentCriteria({});
    setSearchType('admission');
    setTableSearchQuery("");
    setPagination({ page: 1, limit: pagination.limit });
    setShowTable(true);
  }, [pagination.limit]);

  // Handle table search change
  const handleTableSearchChange = useCallback((query: string) => {
    setTableSearchQuery(query);
  }, []);

  // Fetch alumni data
  useEffect(() => {
    if (showTable) {
      setLoading(true);
      
      const fetchData = async () => {
        try {
          let response;
          
          if (searchType === 'criteria') {
            response = await fetchAlumniByCriteria(
              currentCriteria,
              tableSearchQueryRef.current,
              pagination.page,
              pagination.limit
            );
          } else {
            response = await fetchAlumniByAdmissionNumber(
              currentAdmissionNumber,
              tableSearchQueryRef.current,
              pagination.page,
              pagination.limit
            );
          }
          
          
          setAlumniData(response.records || []);
          setTotalCount(response.total_records || 0);
          setTotalEligible(response.total_eligible || 0);
          setTotalAlumni(response.total_alumni || 0);
        } catch (error: any) {
          console.error("Failed to fetch alumni:", error);
          toast.custom((t) => (
            <Toast
              type="error"
              message="Failed to fetch alumni data"
              subText={error?.message || "Please try again"}
              onClose={() => toast.dismiss(t.id)}
            />
          ));
          setAlumniData([]);
          setTotalCount(0);
          setTotalEligible(0);
          setTotalAlumni(0);
        } finally {
          setLoading(false);
        }
      };

      fetchData();
    }
  }, [pagination.page, pagination.limit, showTable, tableSearchQuery, currentCriteria, currentAdmissionNumber, searchType]);

  // Handle pagination change (page and limit)
  const handlePaginationChange = useCallback((newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  }, []);

  // Handle edit alumni
  const handleEditAlumni = useCallback((alumni: AlumniStudent) => {
    setSelectedAlumni(alumni);
    setIsEditMode(true);
    setIsModalOpen(true);
  }, []);

  // Handle add alumni
  const handleAddAlumni = useCallback((alumni: AlumniStudent) => {
    setSelectedAlumni(alumni);
    setIsEditMode(false);
    setIsModalOpen(true);
  }, []);

  // Handle delete alumni - show confirmation modal
  const handleDeleteAlumni = useCallback((alumniId: number) => {
    setAlumniToDelete(alumniId);
    setIsDeleteModalOpen(true);
  }, []);

  // Confirm delete alumni
  const handleConfirmDelete = useCallback(async () => {
    if (!alumniToDelete) return;

    try {
      setFormLoading(true);
      await deleteAlumni(alumniToDelete);
      
      toast.custom((t) => (
        <Toast
          type="success"
          message="Alumni deleted successfully"
          onClose={() => toast.dismiss(t.id)}
        />
      ));

      // Close delete modal
      setIsDeleteModalOpen(false);
      setAlumniToDelete(null);

      // Refresh the data
      if (showTable) {
        const fetchData = async () => {
          try {
            let response;
            
            if (searchType === 'criteria') {
              response = await fetchAlumniByCriteria(
                currentCriteria,
                tableSearchQueryRef.current,
                pagination.page,
                pagination.limit
              );
            } else {
              response = await fetchAlumniByAdmissionNumber(
                currentAdmissionNumber,
                tableSearchQueryRef.current,
                pagination.page,
                pagination.limit
              );
            }
            
            setAlumniData(response.records || []);
            setTotalCount(response.total_records || 0);
            setTotalEligible(response.total_eligible || 0);
            setTotalAlumni(response.total_alumni || 0);
          } catch (error) {
            console.error("Failed to refresh alumni data:", error);
          }
        };
        fetchData();
      }
    } catch (error: any) {
      console.error("Failed to delete alumni:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to delete alumni"
          subText={error?.message || "Please try again"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setFormLoading(false);
    }
  }, [alumniToDelete, showTable, searchType, currentCriteria, currentAdmissionNumber, pagination]);

  // Cancel delete
  const handleCancelDelete = useCallback(() => {
    setIsDeleteModalOpen(false);
    setAlumniToDelete(null);
  }, []);

  // Handle save alumni form
  const handleSaveAlumni = useCallback(async (formData: any) => {
    if (!selectedAlumni) return;

    try {
      setFormLoading(true);
      
      const alumniData = {
        current_phone: formData.current_phone,
        current_email: formData.current_email,
        occupation: formData.occupation,
        address: formData.address,
        // Only include document fields if they have values
        ...(formData.document_filename && formData.document_filename.trim() !== "" ? { document_filename: formData.document_filename } : {}),
        ...(formData.document_upload && formData.document_upload.trim() !== "" ? { document_upload: formData.document_upload } : {}),
        // Add pass out information for new alumni
        ...(isEditMode ? {} : {
          pass_out_session: selectedAlumni.pass_out_session_id,
          pass_out_class: selectedAlumni.pass_out_class_id,
          pass_out_section: selectedAlumni.pass_out_section_id
        })
      };

      if (isEditMode && selectedAlumni.alumni_id) {
        // Update existing alumni
        await updateAlumni(selectedAlumni.alumni_id, alumniData);
      } else {
        // Create new alumni from student
        await createAlumni(selectedAlumni.student_id, alumniData);
      }
      
      toast.custom((t) => (
        <Toast
          type="success"
          message={isEditMode ? "Alumni updated successfully" : "Alumni created successfully"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));

      // Close modal
      setIsModalOpen(false);
      setSelectedAlumni(null);

      // Refresh the data
      if (showTable) {
        const fetchData = async () => {
          try {
            let response;
            
            if (searchType === 'criteria') {
              response = await fetchAlumniByCriteria(
                currentCriteria,
                tableSearchQueryRef.current,
                pagination.page,
                pagination.limit
              );
            } else {
              response = await fetchAlumniByAdmissionNumber(
                currentAdmissionNumber,
                tableSearchQueryRef.current,
                pagination.page,
                pagination.limit
              );
            }
            
            setAlumniData(response.records || []);
            setTotalCount(response.total_records || 0);
            setTotalEligible(response.total_eligible || 0);
            setTotalAlumni(response.total_alumni || 0);
          } catch (error) {
            console.error("Failed to refresh alumni data:", error);
          }
        };
        fetchData();
      }
    } catch (error: any) {
      console.error("Failed to save alumni:", error);
      toast.custom((t) => (
        <Toast
          type="error"
          message="Failed to save alumni information"
          subText={error?.message || "Please try again"}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setFormLoading(false);
    }
  }, [selectedAlumni, isEditMode, showTable, searchType, currentCriteria, currentAdmissionNumber, pagination]);

  // Handle modal close
  const handleModalClose = useCallback(() => {
    setIsModalOpen(false);
    setSelectedAlumni(null);
    setIsEditMode(false);
  }, []);

  return (
    <Stack gap={4}>
      {/* Search Criteria Component */}
      <AlumniSearchCriteria
        onCriteriaSearch={handleCriteriaSearch}
        onAdmissionSearch={handleAdmissionSearch}
        loading={loading}
      />

      {/* View Mode Switcher */}
      {showTable && (
        <div className="flex justify-end">
          <div className="bg-gray-100 rounded-lg p-1 flex">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-[#003DBB] shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <RiListCheck size={18} />
              List View
            </button>
            <button
              onClick={() => setViewMode('details')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'details'
                  ? 'bg-white text-[#003DBB] shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <RiLayoutGridLine size={18} />
              Details View
            </button>
          </div>
        </div>
      )}

      {/* Alumni Data Table */}
      {showTable && viewMode === 'list' && (
        <AlumniDataTable
          data={alumniData}
          totalCount={totalCount}
          loading={loading}
          pagination={pagination}
          tableSearchQuery={tableSearchQuery}
          onTableSearchChange={handleTableSearchChange}
          onPaginationChange={handlePaginationChange}
          onEditAlumni={handleEditAlumni}
          onDeleteAlumni={handleDeleteAlumni}
          onAddAlumni={handleAddAlumni}
          currentCriteria={currentCriteria}
          currentAdmissionNumber={currentAdmissionNumber}
          searchType={searchType}
        />
      )}

      {/* Alumni Grid View */}
      {showTable && viewMode === 'details' && (
        <div className="bg-white rounded-lg shadow p-6">
          {/* Grid Header */}
            <div className="flex items-start flex-shrink-0 mb-6">
            <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
              <RiGraduationCapFill size={28} />
            </div>
            <div>
              <Typography variant="h5" className="text-2xl font-medium text-gray-800">
                Alumni Details
              </Typography>
              <Typography variant="body2" className="text-gray-400 mt-1">
                View and manage alumni records
              </Typography>
            </div>
          </div>

          {/* Grid Cards */}
          {loading ? (
              <div className="w-full bg-white flex items-center justify-center py-12">
                  <div className="text-center">
                    <CircularProgress size={32} color="primary" />
                    <Typography className="mt-2 text-gray-600">Loading alumni details...</Typography>
                  </div>
              </div>
          ) : alumniData.length === 0 ? (
            <div className="text-center py-12">
              <RiGraduationCapFill size={48} className="mx-auto text-gray-300 mb-4" />
              <Typography className="text-gray-500 text-lg">No alumni found</Typography>
              <Typography className="text-gray-400">Try adjusting your search criteria</Typography>
            </div>
          ) : (
            <div className="w-full h-[250px] overflow-y-auto">
              {alumniData.map((alumni) => (
                <GridViewCard
                  key={alumni.student_id}
                  alumni={alumni}
                  onEdit={handleEditAlumni}
                  onDelete={handleDeleteAlumni}
                  onAdd={handleAddAlumni}
                />
              ))}
            </div>
          )}

          {/* Pagination for Grid View - Matching CustomTable Style */}
          {alumniData.length > 0 && (
            <div className="flex relative z-12 items-center justify-between gap-4 px-4 py-3 text-sm text-gray-400 w-full mt-8">
              <MuiStack className="items-center gap-4">
                <span>
                  Showing {alumniData.length === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}–{(pagination.page - 1) * pagination.limit + alumniData.length} of {totalCount}
                </span>
              </MuiStack>
              <MuiStack direction="row" alignItems="center" gap={1.4}>
                {pagination.page > 1 && (
                  <Button
                    disabled={pagination.page <= 1}
                    variant="contained"
                    color="primary"
                    size="small"
                    sx={{ minWidth: 0 }}
                    onClick={() => handlePaginationChange({ ...pagination, page: pagination.page - 1 })}
                    className={`px-3 py-1 rounded bg-[#4E99AD] text-sm ${pagination.page <= 1 ? "bg-[#4E99AD] cursor-not-allowed" : "hover:bg-[#4E99AD]"}`}
                  >
                    Prev
                  </Button>
                )}
                {getPageNumbers().map((page, index) => (
                  <Button
                    key={`${page}-${index}`}
                    variant="contained"
                    color={page === pagination.page ? "primary" : "secondary"}
                    size="small"
                    sx={{ minWidth: 0 }}
                    onClick={() => typeof page === "number" && handlePaginationChange({ ...pagination, page: page as number })}
                  >
                    {page}
                  </Button>
                ))}
                <Button
                  disabled={pagination.page >= Math.ceil(totalCount / pagination.limit)}
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={() => handlePaginationChange({ ...pagination, page: pagination.page + 1 })}
                  className={`px-3 py-1 rounded text-sm bg-[#4E99AD] text-white ${pagination.page >= Math.ceil(totalCount / pagination.limit) ? "bg-gray-300 cursor-not-allowed" : "hover:scale-105"}`}
                >
                  Next
                </Button>
              </MuiStack>
            </div>
          )}
        </div>
      )}

      {/* Alumni Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        size="lg"
        title={isEditMode ? "Edit Alumni Information" : "Add Alumni Information"}
        subTitle={isEditMode ? "Update alumni contact and professional details" : "Add contact and professional details for alumni"}
        icon={<RiGraduationCapFill />}
      >
        <AlumniForm
          isEditMode ={isEditMode}
          alumni={selectedAlumni}
          onSave={handleSaveAlumni}
          onCancel={handleModalClose}
          loading={formLoading}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Delete Alumni"
        message="Are you sure you want to delete this alumni record? This action cannot be undone."
        confirmLabel={formLoading ? "Deleting..." : "Yes, delete it"}
        cancelLabel="Cancel"
        type="delete"
      />

    </Stack>
  );
}