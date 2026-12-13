"use client";

import React, { useEffect, useState } from "react";
import { MdCardMembership } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CommonTable from "@/components/ui/CommonTable";
import toast from 'react-hot-toast';
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill, RiListView } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from '@/components/ui/Toast';
import ConfirmModal from "@/components/ui/ConfirmModal";
import { trytonApiCall } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function MarksheetListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [marksheets, setMarksheets] = useState<any[]>([]);
  const [filteredMarksheets, setFilteredMarksheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [marksheetToDelete, setMarksheetToDelete] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedMarksheet, setSelectedMarksheet] = useState<any>(null);

  useEffect(() => {
    loadMarksheets();
  }, []);

  const loadMarksheets = async () => {
    setLoading(true);
    try {
      const result = await trytonApiCall(
        {
          method: "model.school.marksheet.template.search_read",
          params: [[], 0, null, null, ["id", "name", "background_image"], {}],
        }
      );

      const list = Array.isArray(result) ? result : [];
      console.log("Marksheets:", list);
      setMarksheets(list);
      setFilteredMarksheets(list);
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const loadFullMarksheet = async (id: number) => {
    setLoading(true);
    try {
      const result = await trytonApiCall(
        {
          jsonrpc: "2.0",
          method: "model.school.marksheet.template.read",
          id: 1,
          params: [[id], [
            "id", "name", "exam_name", "school_name", "exam_center", "body_text",
            "footer_text", "printing_date", "header_image", "left_logo", "right_logo",
            "left_sign", "middle_sign", "right_sign", "background_image", "show_name",
            "show_father_name", "show_mother_name", "show_exam_session", "show_admission_no",
            "show_division", "show_rank", "show_roll_number", "show_photo", "show_class",
            "show_section", "show_date_of_birth", "show_remark"
          ], {}],
        }
      );
      const sheet = Array.isArray(result) && result.length > 0 ? result[0] : null;
      if (sheet) {
        setSelectedMarksheet(sheet);
        setIsViewOpen(true);
      } else {
        toast.custom((toastId) => (
          <Toast
            type="error"
            message={t("examination.designMarksheet.toast.notFound")}
            onClose={() => toast.dismiss(toastId.id)}
          />
        ));
      }
    } catch (err: any) {
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.viewFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const deleteMarksheet = async (id: number) => {
    setLoading(true);
    try {
      await trytonApiCall(
        {
          jsonrpc: "2.0",
          method: "model.school.marksheet.template.delete",
          id: 1,
          params: [[id], {}],
        }
      );
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      header: t("examination.designMarksheet.table.certificateName"),
      accessor: "certificate_name",
      className: "w-1/2 text-xs",
      cell: (_: any, row: any) => <div className="text-sm">{row.name}</div>,
    },
    {
      header: t("examination.designMarksheet.table.backgroundImage"),
      accessor: "background_image",
      className: "w-1/2 text-xs",
      cell: (_: any, row: any) => (
        <div className="text-sm">
          {row.background_image ? <img src={row.background_image} alt={t("examination.designMarksheet.preview.alt.background")} className="w-12 h-12" /> : t("examination.designMarksheet.table.na")}
        </div>
      ),
    },
    {
      header: t("examination.designMarksheet.table.action"),
      accessor: "action",
      className: "w-1/4 text-xs",
      cell: (_: any, row: any) => (
        <div className="flex items-center gap-2">
          <button
            title={t("examination.designMarksheet.table.view")}
            onClick={() => loadFullMarksheet(row.id)}
            className="cursor-pointer"
          >
            <RiListView size={20} className="text-gray-400 hover:text-[#4E99AD]" />
          </button>
          <button
            title={t("examination.designMarksheet.table.edit")}
            onClick={() => router.push(`design-marksheet-template/edit/${row.id}`)}
            className="cursor-pointer"
          >
            <RiEdit2Fill size={20} className="text-gray-400 hover:text-lime-600" />
          </button>
          <button
            title={t("examination.designMarksheet.table.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={20} className="text-gray-400 hover:text-red-700" />
          </button>
        </div>
      ),
    },
  ];

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    setSearch(searchValue);
    setCurrentPage(1);
    if (!searchValue.trim()) {
      setFilteredMarksheets(marksheets);
    } else {
      setFilteredMarksheets(
        marksheets.filter((item: any) =>
          item.name.toLowerCase().includes(searchValue.toLowerCase())
        )
      );
    }
  };

  const handleDeleteClick = (item: any) => {
    setMarksheetToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!marksheetToDelete) return;
    setLoading(true);
    try {
      await deleteMarksheet(marksheetToDelete.id);
      toast.custom((toastId) => (
        <Toast
          type="error"
          message={t("examination.designMarksheet.toast.deleted")}
          subText={marksheetToDelete.name}
          onClose={() => toast.dismiss(toastId.id)}
        />
      ));
      await loadMarksheets();
      setMarksheetToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack gap={4}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
              <MdCardMembership size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("examination.designMarksheet.list.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("examination.designMarksheet.list.subtitle")}
              </div>
            </div>
          </div>
          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("examination.designMarksheet.list.searchPlaceholder")}
                  value={search}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            <Button
              text={t("examination.designMarksheet.list.addButton")}
              onClick={() => router.push("design-marksheet-template/add")}
              className="mb-2 h-10 px-6 bg-[#4E99AD] hover:bg-[#4E99AD]/80 text-white"
            />
          </div>
        </Flex>

        <div className="p-4">
          {loading ? (
            <div className="flex justify-center items-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("examination.designMarksheet.list.loading")}
            </div>
          ) : filteredMarksheets.length > 0 ? (
            <CommonTable
              columns={columns}
              data={filteredMarksheets.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
              loading={loading}
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredMarksheets.length}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px] text-gray-400 text-lg font-medium">
              {t("examination.designMarksheet.list.noMarksheetsFound")}
            </div>
          )}
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("examination.designMarksheet.confirm.deleteTitle")}
        message={t("examination.designMarksheet.confirm.deleteMessage")}
        confirmLabel={t("examination.designMarksheet.confirm.confirmLabel")}
        cancelLabel={t("examination.designMarksheet.confirm.cancelLabel")}
        type="delete"
      />

      {isViewOpen && selectedMarksheet && (
        <div className="fixed inset-0 backdrop-blur-3xl bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto">
            <Flex className="justify-between mb-4">
              <h2 className="text-xl font-bold">{t("examination.designMarksheet.preview.title")}</h2>
              <Button 
                text={t("examination.designMarksheet.preview.close")} 
                onClick={() => setIsViewOpen(false)} 
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-black rounded"
              />
            </Flex>
            <div 
              className="marksheet-preview p-4 border border-gray-300"
              style={{
                backgroundImage: selectedMarksheet.background_image ? `url(${selectedMarksheet.background_image})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Header */}
              <div className="text-center mb-4">
                {selectedMarksheet.header_image && (
                  <img src={selectedMarksheet.header_image} alt={t("examination.designMarksheet.preview.alt.header")} className="mx-auto mb-2 w-48" />
                )}
                <h1 className="text-3xl font-bold text-red-800">{selectedMarksheet.school_name || 'MOUNT CARMEL SCHOOL'}</h1>
                <h2 className="text-2xl font-semibold">{selectedMarksheet.exam_name || 'HALF YEARLY EXAM'} {selectedMarksheet.printing_date || '2021'}</h2>
              </div>

              {/* Logos */}
              <Flex className="justify-between mb-4">
                {selectedMarksheet.left_logo && (
                  <img src={selectedMarksheet.left_logo} alt={t("examination.designMarksheet.preview.alt.leftLogo")} className="w-24" />
                )}
                {selectedMarksheet.right_logo && (
                  <img src={selectedMarksheet.right_logo} alt={t("examination.designMarksheet.preview.alt.rightLogo")} className="w-24" />
                )}
              </Flex>

              {/* Student Details */}
              <table className="w-full mb-4 border-collapse">
                <tbody>
                  <tr>
                    <td className="border p-2">{t("examination.designMarksheet.preview.admissionNo")}</td>
                    <td className="border p-2">XXXXXX</td>
                    <td className="border p-2">{t("examination.designMarksheet.preview.rollNumber")}</td>
                    <td className="border p-2">XXXXXX</td>
                    {selectedMarksheet.show_photo && (
                      <td rowSpan={7} className="border p-2 text-center">
                        <img src="/placeholder-photo.jpg" alt={t("examination.designMarksheet.preview.alt.studentPhoto")} className="w-24 h-32 mx-auto" />
                        <p>{t("examination.designMarksheet.preview.noImage")}</p>
                      </td>
                    )}
                  </tr>
                  {selectedMarksheet.show_name && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.name")}</td>
                      <td className="border p-2" colSpan={3}>REETA SINGH</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_father_name && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.fatherName")}</td>
                      <td className="border p-2" colSpan={3}>MANGU SINGH</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_mother_name && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.motherName")}</td>
                      <td className="border p-2" colSpan={3}>SOMATI SINGH</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_date_of_birth && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.dateOfBirth")}</td>
                      <td className="border p-2" colSpan={3}>12/01/2022</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_class && selectedMarksheet.show_section && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.class")}</td>
                      <td className="border p-2" colSpan={3}>1 (A)</td>
                    </tr>
                  )}
                  <tr>
                    <td className="border p-2">{t("examination.designMarksheet.preview.schoolName")}</td>
                    <td className="border p-2" colSpan={3}>{selectedMarksheet.school_name || 'Mount Carmel School'}</td>
                  </tr>
                  <tr>
                    <td className="border p-2">{t("examination.designMarksheet.preview.examCenter")}</td>
                    <td className="border p-2" colSpan={3}>{selectedMarksheet.exam_center || 'GOVT GIRLS H S SCHOOL'}</td>
                  </tr>
                  {selectedMarksheet.show_exam_session && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.examSession")}</td>
                      <td className="border p-2" colSpan={3}>2021-2022</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_division && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.division")}</td>
                      <td className="border p-2" colSpan={3}>Second</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_rank && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.rank")}</td>
                      <td className="border p-2" colSpan={3}>5</td>
                    </tr>
                  )}
                  {selectedMarksheet.show_remark && (
                    <tr>
                      <td className="border p-2">{t("examination.designMarksheet.preview.remark")}</td>
                      <td className="border p-2" colSpan={3}>Good Performance</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Body Text */}
              <p className="text-center mb-4">{selectedMarksheet.body_text || 'CERTIFIED THAT'}</p>

              {/* Marks Table */}
              <table className="w-full border-collapse mb-4">
                <thead>
                  <tr>
                    <th className="border p-2">{t("examination.designMarksheet.preview.marksTable.subject")}</th>
                    <th className="border p-2">{t("examination.designMarksheet.preview.marksTable.maxMarks")}</th>
                    <th className="border p-2">{t("examination.designMarksheet.preview.marksTable.minMarks")}</th>
                    <th className="border p-2">{t("examination.designMarksheet.preview.marksTable.marksObtained")}</th>
                    <th className="border p-2">{t("examination.designMarksheet.preview.marksTable.remarks")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border p-2">HINDI [SPECIAL]</td>
                    <td className="border p-2">100</td>
                    <td className="border p-2">33</td>
                    <td className="border p-2">065</td>
                    <td className="border p-2">DISTIN</td>
                  </tr>
                  <tr>
                    <td className="border p-2">ENGLISH [GENERAL]</td>
                    <td className="border p-2">100</td>
                    <td className="border p-2">33</td>
                    <td className="border p-2">061</td>
                    <td className="border p-2"></td>
                  </tr>
                  <tr>
                    <td className="border p-2">PHYSICS</td>
                    <td className="border p-2">100</td>
                    <td className="border p-2">25</td>
                    <td className="border p-2">066</td>
                    <td className="border p-2"></td>
                  </tr>
                  <tr>
                    <td className="border p-2">CHEMISTRY</td>
                    <td className="border p-2">100</td>
                    <td className="border p-2">027</td>
                    <td className="border p-2">049</td>
                    <td className="border p-2"></td>
                  </tr>
                  <tr>
                    <td className="border p-2">MATHEMATICS</td>
                    <td className="border p-2">100</td>
                    <td className="border p-2">33</td>
                    <td className="border p-2">083</td>
                    <td className="border p-2"></td>
                  </tr>
                  <tr>
                    <td className="border p-2">{t("examination.designMarksheet.preview.marksTable.total")}</td>
                    <td className="border p-2">500</td>
                    <td className="border p-2">{t("examination.designMarksheet.preview.marksTable.grandTotal")}</td>
                    <td className="border p-2">284</td>
                    <td className="border p-2"></td>
                  </tr>
                </tbody>
              </table>

              <p className="mb-2">{t("examination.designMarksheet.preview.grandTotalInWords")}: TWO HUNDRED EIGHTY FOUR</p>
              <p className="mb-4">{t("examination.designMarksheet.preview.result")}: PASS IN SECOND DIVISION</p>

              {/* Signatures */}
              <Flex className="justify-between mb-4">
                {selectedMarksheet.left_sign && (
                  <img src={selectedMarksheet.left_sign} alt={t("examination.designMarksheet.preview.alt.leftSign")} className="w-32" />
                )}
                {selectedMarksheet.middle_sign && (
                  <img src={selectedMarksheet.middle_sign} alt={t("examination.designMarksheet.preview.alt.middleSign")} className="w-32" />
                )}
                {selectedMarksheet.right_sign && (
                  <img src={selectedMarksheet.right_sign} alt={t("examination.designMarksheet.preview.alt.rightSign")} className="w-32" />
                )}
              </Flex>

              {/* Footer */}
              <p className="text-center">{selectedMarksheet.footer_text || ''}</p>
            </div>
          </div>
        </div>
      )}
    </Stack>
  );
}