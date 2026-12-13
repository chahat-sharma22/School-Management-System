import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CurrencyState {
  currencyCode: string | null;
  currencySymbol: string | null;
  setCurrency: (code: string | null, symbol: string | null) => void;
  clear: () => void;
}

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set) => ({
      currencyCode: null,
      currencySymbol: null,
      setCurrency: (code, symbol) => {
        // Default only when BOTH are null/empty
        const codeOrNull = code && code.trim() ? code : null;
        const symbolOrNull = symbol && symbol.trim() ? symbol : null;
        if (!codeOrNull && !symbolOrNull) {
          set({ currencyCode: 'USD', currencySymbol: '$' });
          return;
        }
        set({ currencyCode: codeOrNull, currencySymbol: symbolOrNull });
      },
      clear: () => set({ currencyCode: null, currencySymbol: null }),
    }),
    { name: 'currency-store' }
  )
);


