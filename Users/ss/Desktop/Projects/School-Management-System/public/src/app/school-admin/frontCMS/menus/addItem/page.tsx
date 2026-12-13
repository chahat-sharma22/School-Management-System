"use client";

import React, { useState, useRef, useEffect } from "react";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { useRouter, useSearchParams } from "next/navigation";
import { Trash2, GripVertical, Edit } from "lucide-react";
import { fetchPages, PagesData } from "@/shared/services/frontCMS/Pages/page";
import { createMenuItem, fetchMenuWithItems, deleteMenuItem, updateMenuItem, type CreateMenuItemData, type MenuItemData } from "@/shared/services/frontCMS/Menus/page";
import { RiDeleteBin5Fill, RiEdit2Fill } from "react-icons/ri";
import { useTranslation } from "react-i18next";

const AddMenu: React.FC = () => {
  const { t } = useTranslation();
  const [menuItem, setMenuItem] = useState("");
  const [externalUrl, setExternalUrl] = useState(false);
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [externalUrlAddress, setExternalUrlAddress] = useState("");
  const [selectedPage, setSelectedPage] = useState("");
  const [loading, setLoading] = useState(false);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [pagesOptions, setPagesOptions] = useState<{ label: string; value: string }[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemData[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [editingItem, setEditingItem] = useState<MenuItemData | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const menuIdStr = searchParams.get('id');
  const menuId = menuIdStr ? parseInt(menuIdStr, 10) : null;

  useEffect(() => {
    const initialize = async () => {
      if (!menuId) {
        toast.error(t("addMenu.toast.menuIdMissing"));
        router.push("/school-admin/frontCMS/menus");
        return;
      }

      try {
        const menuWithItems = await fetchMenuWithItems(menuId);
        if (menuWithItems) {
          setMenuItems(menuWithItems.menu_items);
        } else {
          toast.error(t("addMenu.toast.menuNotFound"));
        }
      } catch (error) {
        console.error("Failed to fetch menu items:", error);
        toast.error(t("addMenu.toast.loadMenuError"));
      }

      try {
        const pages: PagesData[] = await fetchPages();
        const options = [
          { label: t("addMenu.fields.selectPlaceholder"), value: "" },
          ...pages.map((page) => ({ label: page.title, value: page.id.toString() })),
        ];
        setPagesOptions(options);
      } catch (error) {
        console.error("Failed to fetch pages:", error);
        toast.error(t("addMenu.toast.loadPagesError"));
      } finally {
        setPagesLoading(false);
      }
    };

    initialize();
  }, [menuId, router, t]);

  const handleEdit = (item: MenuItemData) => {
    setEditingItem(item);
    setMenuItem(item.menu_item);
    setExternalUrl(!!item.external_url);
    setOpenInNewTab(!!item.new_tab);
    setExternalUrlAddress(item.external_url_address || "");
    setSelectedPage(item.page ? item.page.id.toString() : "");
  };

  const handleExternalUrlToggle = (checked: boolean) => {
    setExternalUrl(checked);
    if (!checked) {
      setExternalUrlAddress("");
    }
  };

  const handleSubmit = async () => {
    if (!menuItem) {
      toast.error(t("addMenu.toast.required"));
      return;
    }

    if (externalUrl && !externalUrlAddress) {
      toast.error(t("addMenu.toast.externalUrlRequired"));
      return;
    }

    if (!externalUrl && !selectedPage) {
      toast.error(t("addMenu.toast.pageRequired"));
      return;
    }

    setLoading(true);
    try {
      const menuItemData: Omit<CreateMenuItemData, 'menu'> = {
        menu_item: menuItem,
        external_url: externalUrl,
        new_tab: openInNewTab,
        external_url_address: externalUrlAddress,
      };

      if (selectedPage) {
        (menuItemData as any).page = parseInt(selectedPage, 10);
      }

      if (editingItem) {
        await updateMenuItem(editingItem.id, menuItemData);
        toast.success(t("addMenu.toast.updateSuccess"));
        setEditingItem(null);
      } else {
        const createData: CreateMenuItemData = {
          ...menuItemData,
          menu: menuId!,
        };
        await createMenuItem(createData);
        toast.success(t("addMenu.toast.createSuccess"));
      }

      try {
        const menuWithItems = await fetchMenuWithItems(menuId!);
        if (menuWithItems) {
          setMenuItems(menuWithItems.menu_items);
        }
      } catch (error) {
        console.error("Failed to refresh menu items:", error);
      }

      setMenuItem("");
      setExternalUrl(false);
      setOpenInNewTab(false);
      setExternalUrlAddress("");
      setSelectedPage("");
    } catch (err: any) {
      const action = editingItem ? t("addMenu.buttons.update").toLowerCase() : t("addMenu.buttons.save").toLowerCase();
      toast.error(t("addMenu.toast.saveError", { action, msg: err?.message || "" }));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMenu = (menuItemId: number) => {
    setItemToDelete(menuItemId);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      try {
        await deleteMenuItem(itemToDelete);
        toast.success(t("addMenu.toast.deleteSuccess"));

        try {
          const menuWithItems = await fetchMenuWithItems(menuId!);
          if (menuWithItems) {
            setMenuItems(menuWithItems.menu_items);
          }
        } catch (error) {
          console.error("Failed to refresh menu items:", error);
        }
      } catch (error: any) {
        toast.error(`Failed to delete menu item: ${error?.message || ""}`);
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const buttonText = editingItem ? t("addMenu.buttons.update") : t("addMenu.buttons.save");

  return (
    <Stack gap={4} className="mx-auto relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">
          {editingItem ? t("addMenu.title.edit") : t("addMenu.title.add")}
        </h2>
      </div>
      {loading && <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>}
      {!loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4 bg-white p-4 shadow-sm rounded-sm h-100">
              <FormField label={t("addMenu.fields.menuItem")} required>
                <Input
                  value={menuItem}
                  onChange={(e) => setMenuItem(e.target.value)}
                  placeholder={t("addMenu.fields.menuItem")}
                  required
                  className="w-full"
                />
              </FormField>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{t("addMenu.fields.externalUrl")}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={externalUrl}
                      onChange={(e) => handleExternalUrlToggle(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{t("addMenu.fields.openInNewTab")}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={openInNewTab}
                      onChange={(e) => setOpenInNewTab(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
              <FormField label={t("addMenu.fields.externalUrlAddress")}>
                <Input
                  value={externalUrlAddress}
                  onChange={(e) => setExternalUrlAddress(e.target.value)}
                  placeholder={t("addMenu.fields.externalUrlAddress")}
                  className="w-full mt-4"
                  disabled={!externalUrl}
                />
              </FormField>
              <FormField label={t("addMenu.fields.pages")}>
                <select
                  value={selectedPage}
                  onChange={(e) => setSelectedPage(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-500"
                  disabled={pagesLoading}
                >
                  {pagesOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {pagesLoading && <p className="text-sm text-gray-500 mt-1">{t("addMenu.fields.loadingPages")}</p>}
              </FormField>
              <div className="flex justify-end pt-4 border-t border-gray-200">
                <Button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full sm:w-auto px-4 py-2 text-sm bg-blue-800 hover:bg-blue-900 cursor-pointer"
                  disabled={loading}
                >
                  {buttonText}
                </Button>
              </div>
            </div>
            <div className="lg:col-span-1 bg-white p-2 rounded-sm shadow-sm min-h-screen">
              <div className="p-2 sm:p-4">
                <h3 className="text-sm font-medium pb-2 mb-4">{t("addMenu.list.title")}</h3>
                {menuItems.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">{t("addMenu.list.empty")}</p>
                ) : (
                  <div className="space-y-1 max-h-96 overflow-y-auto min-h-screen">
                    {menuItems.map((menuItem) => (
                      <div
                        key={menuItem.id}
                        className="flex items-center justify-between p-2 border border-gray-200 rounded-md bg-gray-50"
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          <GripVertical className="w-4 h-4 text-gray-400 cursor-move flex-shrink-0" />
                          <span className="text-sm font-medium text-gray-900 truncate">
                            {menuItem.menu_item}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(menuItem)}
                            className="p-1 text-xs text-gray-500 rounded cursor-pointer hover:text-gray-700"
                            title={t("addMenu.modal.editTooltip")}
                          >
                            <RiEdit2Fill size={18} className="text-gray-400 hover:text-lime-600" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMenu(menuItem.id)}
                            className="p-1 text-xs text-gray-500 rounded cursor-pointer hover:text-gray-700"
                            title={t("addMenu.modal.deleteTooltip")}
                          >
                            <RiDeleteBin5Fill size={18} className="text-gray-400 hover:text-red-700" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-semibold text-slate-800">{t("addMenu.modal.title")}</h2>
            <p className="mt-2 text-sm text-slate-600">{t("addMenu.modal.description")}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                {t("addMenu.buttons.cancel")}
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                {t("addMenu.buttons.deleteConfirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </Stack>
  );
};

export default AddMenu;