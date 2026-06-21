import { createContext, useContext } from 'react';
import { FormData } from '../types/form';

export interface ScanContextValue {
  isFromScan: boolean;
  isModified: (section: keyof FormData, key: string) => boolean;
  changedCount: number;
}

export const ScanContext = createContext<ScanContextValue>({
  isFromScan: false,
  isModified: () => false,
  changedCount: 0,
});

export function useScan(): ScanContextValue {
  return useContext(ScanContext);
}

/** Pequeno badge "editado" para labels de campos modificados */
export function EditedBadge() {
  return (
    <span className="ml-1.5 inline-block text-[10px] font-semibold text-amber-700 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-full align-middle leading-none">
      editado
    </span>
  );
}
