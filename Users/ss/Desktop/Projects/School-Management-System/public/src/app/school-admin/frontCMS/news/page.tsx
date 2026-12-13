"use client";

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { MdArticle } from "react-icons/md";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import CustomTable from "@/shared/core/CustomTable";
import { fetchNews, deleteNews } from "@/shared/services/frontCMS/News/page";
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

interface NewsItem {
  id: number;
  title: string;
  date: string;
  url: string;
}

export default function NewsListPage() {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<NewsItem | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const actions = getModuleActions("Front CMS", "News")

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 500);
    handleSearchChange();
    return () => {
      handleSearchChange.cancel();
    };
  }, [searchTerm, t]);

  const fetchNewsItems = useCallback(async () => {
    setLoading(true);
    try {
      const rawNews = await fetchNews();
      const mappedNews: NewsItem[] = rawNews.map((n: any) => ({
        id: n.id,
        title: n.title || "",
        date: n.date || "",
        url: n.url || ""
      }));
      setNewsItems(mappedNews);
      setTotal(mappedNews.length);
    } catch (err: any) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("newsList.actions.fetchFailed")}
          subText={err?.message || ""}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      setNewsItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchNewsItems();
  }, [fetchNewsItems]);

  const sortedFiltered = useMemo(() => {
    let arr = [...newsItems];
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      arr = arr.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.date.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q)
      );
    }
    if (sortConfig) {
      arr.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof NewsItem];
        const bVal = b[sortConfig.key as keyof NewsItem];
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
  }, [newsItems, searchTerm, sortConfig]);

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

  const handleDeleteClick = (item: NewsItem) => {
    setItemToDelete(item);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setLoading(true);
    try {
      await deleteNews(itemToDelete.id);
      toast.custom((tItem) => (
        <Toast
          type="info"
          message={t("newsList.actions.deleted")}
          subText={itemToDelete.title}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      await fetchNewsItems();
      setItemToDelete(null);
      setDeleteConfirmOpen(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t("newsList.actions.deleteFailed")}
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

  const handleNewNews = () => {
    router.push("/school-admin/frontCMS/news/addNews");
  };

  const handleEdit = (newsId: number) => {
    router.push(`/school-admin/frontCMS/news/addNews?id=${newsId}`);
  };

  const columns = [
    {
      header: t("newsList.columns.title"),
      accessor: "title",
      width: "300px",
      minWidth: "250px",
      sortable: true,
      cell: (_: any, row: any) => <div className="text-sm">{row.title}</div>
    },
    {
      header: t("newsList.columns.date"),
      accessor: "date",
      width: "150px",
      minWidth: "120px",
      sortable: true,
      align: "center" as const,
      cell: (_: any, row: any) => <div className="text-sm">{row.date}</div>
    },
    {
      header: t("newsList.columns.url"),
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
      header: t("newsList.columns.action"),
      accessor: "action",
      width: "120px",
      minWidth: "100px",
      align: "center" as const,
      cell: (_: any, row: any) => (
        <div className="flex justify-center items-center gap-4">
          {actions?.includes("EDIT") && (
            <button title={t("newsList.actions.edit")} onClick={() => handleEdit(row.id)} className="cursor-pointer">
            <RiEdit2Fill size={22} className="text-gray-400 hover:text-lime-600" />
          </button>)}
          {actions?.includes("DELETE") && (
            <button
            title={t("newsList.actions.delete")}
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
              <MdArticle size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                {t("newsList.title")}
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                {t("newsList.subtitle")}
              </div>
            </div>
          </div>

          <div className="flex flex-1 justify-end items-end gap-4">
            <div className="w-full md:w-auto max-w-lg">
              <FormField>
                <Input
                  placeholder={t("newsList.search.placeholder")}
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full h-10"
                />
              </FormField>
            </div>
            {actions?.includes("ADD") && (
            <Button
              text={t("newsList.actions.add")}
              onClick={handleNewNews}
              className="mb-2 h-10 px-6 !bg-[#003EBF] text-white"
            />
            )}
          </div>

          <div className="flex justify-end -ml-2">
            <ExportMenu
              model="school.frontCMS.news"
              userId={Number(localStorage.getItem('userId')) || 1}
              fields={[
                "title",
                "date",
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
              className="min-w-[900px] w-full"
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
        title={t("newsList.modal.deleteTitle")}
        message={t("newsList.modal.deleteMessage")}
        confirmLabel={t("newsList.modal.confirm")}
        cancelLabel={t("newsList.modal.cancel")}
        type="delete"
      />
    </Stack>
  );
}
