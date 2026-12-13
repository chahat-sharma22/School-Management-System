import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useCurrencyStore } from "@/lib/store/currencyStore"

export interface Tenant {
  id: number;
  name: string;
  email: string;
  current_session_id : number;
  currency : string;
  currency_symbol : string;
  is_base_branch : boolean;
  institution_code?: string;
  city?: string;
  address?: string;
  phone?: string;
  website?: string;
  is_active : boolean;
}

interface TenantState {
  currentTenant: Tenant | null;
  allTenants : Tenant[] | [];
  setAllTenants : (tenants : Tenant[]) => void;
  setTenant: (tenant: Tenant) => void;
  switchBranch: (branch: Tenant) => void;
  getTenantId: () => number | null;
  getTenantName: () => string | null;
  clearTenant: () => void;
}

export const useTenantStore = create<TenantState>()(
  persist(
    (set, get) => ({
      currentTenant: null,
      allTenants : [],
      
      setTenant: (tenant: Tenant) => {
        set({ currentTenant: tenant });
        // === Updating Local Storage on setting Tenant
        localStorage.setItem("tenantIDs", String(tenant.id));
        localStorage.setItem("schoolName", tenant.name);
        localStorage.setItem("currentSessionId", String(tenant.current_session_id));
        const currencyCode = tenant.currency;
        const currencySymbol = tenant.currency_symbol;
        useCurrencyStore.getState().setCurrency(currencyCode, currencySymbol);
      },

      setAllTenants : (tenants : Tenant[]) => {
        set({ allTenants : tenants });
      },

      getAllTenants : () => {
        try {
          const state = get();
          return state.allTenants;
        } catch (error) {
          console.error("Error getting all tenants", error);
          return [];
        }
      },
      
      switchBranch: (branch: Tenant) => {
        set({ currentTenant: branch });
        // Update localStorage
        localStorage.setItem("tenantIDs", String(branch.id));
        localStorage.setItem("schoolName", branch.name);
        localStorage.setItem("currentSessionId", String(branch.current_session_id));
        const currencyCode = branch.currency;
        const currencySymbol = branch.currency_symbol;
        useCurrencyStore.getState().setCurrency(currencyCode, currencySymbol);
      },
      
      getTenantId: () => {
        const state = get();
        return state.currentTenant?.id || null;
      },
      
      getTenantName: () => {
        const state = get();
        return state.currentTenant?.name || null;
      },
      
      clearTenant: () => {
        set({ currentTenant: null });
        localStorage.removeItem("tenantIDs");
        localStorage.removeItem("schoolName");
      }
    }),
    {
      name: 'tenant-storage', // unique name for localStorage key
      partialize: (state) => ({ 
        currentTenant: state.currentTenant,
        allTenants: state.allTenants 
      }), // persist both currentTenant and allTenants
    }
  )
);