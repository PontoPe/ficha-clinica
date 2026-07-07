import { createContext, useContext } from 'react';

/**
 * Controla se o app pode fazer consultas online que enviam dados do paciente
 * para fora do dispositivo (RxNav/NLM e Claude API).
 *
 * Padrão: DESLIGADO. Nada sai do dispositivo sem consentimento explícito.
 * A escolha é guardada em sessionStorage — some ao fechar a aba (PC compartilhado).
 */
export const ONLINE_CONSENT_KEY = 'allow-online-lookups';

export interface PrivacyValue {
  allowOnline: boolean;
  setAllowOnline: (v: boolean) => void;
}

export const PrivacyContext = createContext<PrivacyValue>({
  allowOnline: false,
  setAllowOnline: () => {},
});

export function usePrivacy(): PrivacyValue {
  return useContext(PrivacyContext);
}

export function readOnlineConsent(): boolean {
  try {
    return sessionStorage.getItem(ONLINE_CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}
