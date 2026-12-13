import { trytonApiCall } from "@/lib/utils";

export interface CreateMenuData {
  menu: string;
  description?: string;
}

export interface MenuData {
  id: number;
  menu: string;
  description: string;
}

export interface CreateMenuItemData {
  menu: number;
  menu_item: string;
  external_url?: boolean;
  new_tab?: boolean;
  external_url_address?: string;
  page?: number;
}

export interface UpdateMenuItemData {
  menu_item: string;
  external_url?: boolean;
  new_tab?: boolean;
  external_url_address?: string;
  page?: number;
}

export interface MenuItemData {
  id: number;
  menu_item: string;
  external_url: boolean;
  new_tab: boolean;
  external_url_address: string;
  page?: {
    id: number;
    title: string;
  };
}

export interface MenuWithItems {
  id: number;
  menu: string;
  description: string;
  menu_items: MenuItemData[];
}

export async function createMenu(menuData: CreateMenuData): Promise<void> {
  const createData: any = {
    menu: menuData.menu,
    description: menuData.description || "",
    tenant: Number(localStorage.getItem('tenantIDs')),
  };

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
}

export async function createMenuItem(menuItemData: CreateMenuItemData): Promise<void> {
  const createData: any = {
    menu: menuItemData.menu,
    menu_item: menuItemData.menu_item,
    external_url: menuItemData.external_url ?? false,
    new_tab: menuItemData.new_tab ?? false,
    external_url_address: menuItemData.external_url_address || "",
  };

  if (menuItemData.page !== undefined) {
    createData.page = menuItemData.page;
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.item.create",
    params: [
      [createData],
      {},
    ],
  };

  await trytonApiCall(payload);
}

export async function updateMenuItem(menuItemId: number, menuItemData: UpdateMenuItemData): Promise<void> {
  const updateData: any = {
    menu_item: menuItemData.menu_item,
    external_url: menuItemData.external_url ?? false,
    new_tab: menuItemData.new_tab ?? false,
    external_url_address: menuItemData.external_url_address || "",
  };

  if (menuItemData.external_url) {
    updateData.page = menuItemData.page;
  } else if (menuItemData.page !== undefined) {
    updateData.page = menuItemData.page;
  }

  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.item.write",
    params: [
      [menuItemId],
      updateData,
      {}
    ],
  };

  await trytonApiCall(payload);
}

export async function deleteMenu(menuId: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.delete",
    params: [
      [menuId],
      {},
    ],
  };

  await trytonApiCall(payload);
}

export async function deleteMenuItem(menuItemId: number): Promise<void> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.item.delete",
    params: [
      [menuItemId],
      {},
    ],
  };

  await trytonApiCall(payload);
}

export async function fetchMenus(): Promise<MenuData[]> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.search_read",
    params: [
      [],
      0,
      null,
      null,
      [
        "id",
        "menu",
        "description"
      ],
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  const rawMenus = response || [];

  const mappedMenus: MenuData[] = rawMenus.map((menu: any) => ({
    id: menu.id,
    menu: menu.menu || "",
    description: menu.description || "",
  }));

  return mappedMenus;
}

export async function fetchMenuWithItems(menuId: number): Promise<MenuWithItems | null> {
  const payload = {
    jsonrpc: "2.0",
    method: "model.school.menu.search_read",
    params: [
      [["id", "=", menuId]],
      0,
      null,
      null,
      [
        "id",
        "menu",
        "description",
        "menu_items.id",
        "menu_items.menu_item",
        "menu_items.external_url",
        "menu_items.external_url_address",
        "menu_items.new_tab",
        "menu_items.page.id",
        "menu_items.page.title"
      ],
      {}
    ]
  };

  const response = await trytonApiCall(payload);
  if (!response || response.length === 0) return null;

  const rawMenu = response[0];

  const mappedMenuItems: MenuItemData[] = (rawMenu["menu_items."] || []).map((item: any) => ({
    id: item.id,
    menu_item: item.menu_item || "",
    external_url: item.external_url || false,
    new_tab: item.new_tab || false,
    external_url_address: item.external_url_address || "",
    page: item["page."] ? {
      id: item["page."].id,
      title: item["page."].title || ""
    } : undefined,
  }));

  const mappedMenu: MenuWithItems = {
    id: rawMenu.id,
    menu: rawMenu.menu || "",
    description: rawMenu.description || "",
    menu_items: mappedMenuItems,
  };

  return mappedMenu;
}