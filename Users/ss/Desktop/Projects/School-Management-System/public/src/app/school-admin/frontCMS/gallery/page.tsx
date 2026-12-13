"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { MdPhotoLibrary } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import { fetchGalleries, deleteGallery } from "@/shared/services/frontCMS/Gallery/page";
import { debounce } from "lodash";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { RiEdit2Fill, RiDeleteBin5Fill } from "react-icons/ri";
import Stack from "@/components/ui/Stack";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Toast from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ExportMenu from "@/components/ui/ExportMenu";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

interface GalleryItem {
  id: number;
  title: string;
  url: string;
}

export default function GalleryListPage() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<GalleryItem | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front CMS", "Gallery");

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    handleSearchChange();
    return () => {
      handleSearchChange.cancel();
    };
  }, [searchTerm, t]);

  const fetchGalleryItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchGalleries();
      const mappedItems: GalleryItem[] = data.map((g: any) => ({
        id: g.id,
        title: g.title,
        url: g.url || ""
      }));
      setGalleryItems(mappedItems);
      setTotal(mappedItems.length);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("galleryList.actions.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setGalleryItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchGalleryItems();
  }, [fetchGalleryItems]);

  const sortedFiltered = useMemo(() => {
    let arr = [...galleryItems];
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      arr = arr.filter((item) => item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q));
    }
    if (sortConfig) {
      arr.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof GalleryItem];
        const bVal = b[sortConfig.key as keyof GalleryItem];
        if (aVal < bVal) {
          return sortConfig.direction === "asc" ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === "asc" ? 1 : -1;
        }
        return 0;
      });
    }
    return arr;
  }, [galleryItems, searchTerm, sortConfig]);

  const totalPages = Math.ceil(sortedFiltered.length / pagination.limit);
  const startIndex = (pagination.page - 1) * pagination.limit;
  const endIndex = startIndex + pagination.limit;
  const currentRecords = sortedFiltered.slice(startIndex, endIndex);

  const handleSort = useCallback((config: { key: string; direction: "asc" | "desc" }) => {
    setSortConfig(config);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleDeleteClick = (item: GalleryItem) => {
    setItemToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setLoading(true);
    try {
      await deleteGallery(itemToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("galleryList.actions.deleted")}
          subText={itemToDelete.title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await fetchGalleryItems();
      setItemToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("galleryList.actions.deleteFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
    } finally {
      setLoading(false);
    }
  };

  const handlePaginationChange = (newPagination: { page: number; limit: number }) => {
    setPagination(newPagination);
  };

  const handleNewGallery = () => {
    router.push("/school-admin/frontCMS/gallery/addGallery");
  };

  const handleEdit = (galleryId: number) => {
    router.push(`/school-admin/frontCMS/gallery/addGallery?id=${galleryId}`);
  };

  const columns = [
    {
      header: t("galleryList.columns.title"),
      accessor: "title",
      width: "300px",
      minWidth: "250px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.title}</div>
    },
    {
      header: t("galleryList.columns.url"),
      accessor: "url",
      width: "400px",
      minWidth: "300px",
      sortable: true,
      cell: (_: any, row: any) => (
        <a
          href={row.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline text-sm break-all"
        >
          {row.url}
        </a>
      )
    },
    {
      header: t("galleryList.columns.action"),
      accessor: "action",
      width: "120px",
      minWidth: "100px",
      align: "center" as const,
      cell: (_: any, row: any) => (
        <div className="flex justify-center items-center gap-4">
          {actions?.includes("EDIT") && (
            <button title={t("galleryList.actions.edit")} onClick={() => handleEdit(row.id)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>
        )}
          {actions?.includes("DELETE") && (<button
            title={t("galleryList.actions.delete")}
            onClick={() => handleDeleteClick(row)}
            className="cursor-pointer"
          >
            <RiDeleteBin5Fill size={22} className="text-gray-400 hover:text-red-700" />
          </button>)}
        </div>
      )
    }
  ];

  return (
    <Stack gap={6}>
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
        <Flex className="flex-col md:flex-row md:items-start md:justify-between p-4 gap-4">
          <div className="flex items-start flex-shrink-0">
            <div className="bg-blue-light text-blue rounded-full p-3 mr-4">
              <MdPhotoLibrary size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("galleryList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("galleryList.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("galleryList.search.placeholder")}
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {actions?.includes("ADD") && (
            <Button
              text={t("galleryList.actions.add")}
              onClick={handleNewGallery}
              className="mb-2 h-10 px-6 !bg-[#003EBF] text-white"
            />
            )}
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.frontCMS.gallery"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "title",
                "url",
              ]}
              options={['csv', 'excel', 'pdf', 'print']}
              tableRef={tableRef}
            />
          </div>
        </Flex>

        <div className="p-4 overflow-x-auto">
          <div ref={tableRef} className="table-print-container">
          {actions?.includes("VIEW") && (
            <CustomTable
              columns={columns}
              data={currentRecords}
              loading={loading}
              pagination={pagination}
              totalItems={sortedFiltered.length}
              onPaginationChange={handlePaginationChange}
              onSort={handleSort}
              defaultSort={sortConfig || undefined}
              className="min-w-[800px] w-full"
              maxHeight="600px"
            />
            )}
          </div>
        </div>
      </section>

      <ConfirmModal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title={t("galleryList.modal.deleteTitle")}
        message={t("galleryList.modal.deleteMessage")}
        confirmLabel={t("galleryList.modal.confirm")}
        cancelLabel={t("galleryList.modal.cancel")}
        type="delete"
      />
    </Stack>
  );
}
