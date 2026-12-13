"use client";

import React, { useState, useRef, useEffect } from "react";
import Stack from "@/components/ui/Stack";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { FormField } from "@/components/forms/FormField";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createMenu, fetchMenus, deleteMenu, type MenuData } from "@/shared/services/frontCMS/Menus/page";
import { RiDeleteBin5Fill } from "react-icons/ri";
import { useTranslation } from "react-i18next";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";

const AddMenu: React.FC = () => {
  const { t } = useTranslation();
  const [menuTitle, setMenuTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [menus, setMenus] = useState<MenuData[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const actions = getModuleActions("Front CMS", "Menus")
  const router = useRouter();

  const loadMenus = async () => {
    try {
      const data = await fetchMenus();
      setMenus(data);
    } catch (err: any) {
      toast.error(`${t("addMenu.toast.createError")}: ${err?.message || ""}`);
    }
  };

  useEffect(() => {
    loadMenus();
  }, [t]);

  const handleSubmit = async () => {
    if (!menuTitle) {
      toast.error(t("addMenu.toast.required"));
      return;
    }

    setLoading(true);
    try {
      await createMenu({
        menu: menuTitle,
        description
      });
      toast.success(t("addMenu.toast.createSuccess"));
      await loadMenus();
      setMenuTitle("");
      setDescription("");
    } catch (err: any) {
      toast.error(`${t("addMenu.toast.createError")}: ${err?.message || ""}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubmenu = (menuId: number) => {
    router.push(`/school-admin/frontCMS/menus/addItem?id=${menuId}`);
  };

  const handleDeleteMenu = (menuId: number) => {
    setItemToDelete(menuId);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      try {
        await deleteMenu(itemToDelete);
        toast.success(t("addMenu.toast.deleteSuccess"));
        await loadMenus();
      } catch (error: any) {
        toast.error(`${t("addMenu.toast.deleteError")}: ${error?.message || ""}`);
      }
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  return (
    <>
    {actions?.includes("VIEW") && (
    <Stack gap={4} className="mx-auto relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">{t("addMenu.title")}</h2>
      </div>
      {loading && (
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
      {!loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {actions?.includes("ADD") && (
            <div className="lg:col-span-1 space-y-4 bg-white p-4 shadow-sm rounded-sm">
              <FormField label={t("addMenu.form.menuLabel")} required>
                <Input
                  value={menuTitle}
                  onChange={(e) => setMenuTitle(e.target.value)}
                  placeholder={t("addMenu.form.menuPlaceholder")}
                  required
                  className="w-full"
                />
              </FormField>
              <FormField label={t("addMenu.form.descriptionLabel")}>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("addMenu.form.descriptionPlaceholder")}
                  className="w-full p-2 border border-gray-300 rounded-md resize-vertical min-h-[100px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                />
              </FormField>
              <div className="flex justify-end pt-4 border-t border-gray-200">
                <Button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full sm:w-auto px-4 py-2 text-sm bg-blue-800 hover:bg-blue-900 cursor-pointer"
                  disabled={loading}
                >
                  {t("addMenu.form.save")}
                </Button>
              </div>
            </div>
            )}
            <div className="lg:col-span-2 bg-white p-2 rounded-sm shadow-sm">
              <div className=" p-2 sm:p-4">
                <h3 className="text-sm font-medium pb-2 mb-4">{t("addMenu.list.title")}</h3>
                {menus.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">{t("addMenu.list.empty")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {t("addMenu.list.columns.title")}
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {t("addMenu.list.columns.description")}
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {t("addMenu.list.columns.actions")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {menus.map((menu) => (
                          <tr key={menu.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {menu.menu}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">{menu.description}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center gap-2 justify-end">
                                {actions?.includes("ADD") && (
                                <button
                                  type="button"
                                  onClick={() => handleAddSubmenu(menu.id)}
                                  className="p-1 text-xs text-gray-500 rounded cursor-pointer hover:text-gray-700"
                                  title={t("addMenu.actions.addSubmenu")}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                                )}
                                {actions?.includes("DELETE") && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMenu(menu.id)}
                                  className="p-1 text-xs text-gray-500 rounded cursor-pointer hover:text-gray-700"
                                  title={t("addMenu.actions.deleteMenu")}
                                >
                                  <RiDeleteBin5Fill size={18} className="text-gray-400 hover:text-red-700" />
                                </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h2 className="text-lg font-semibold text-slate-800">{t("addMenu.modal.deleteTitle")}</h2>
            <p className="mt-2 text-sm text-slate-600">{t("addMenu.modal.deleteMessage")}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
              >
                {t("addMenu.modal.cancel")}
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors"
              >
                {t("addMenu.modal.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </Stack>
    )}
    </>
  );
};

export default AddMenu;
