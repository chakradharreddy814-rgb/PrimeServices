import { createContext, useContext } from 'react';

// No-op fallback keeps components usable outside the provider (e.g. tests).
const noop = () => {};

export const ToastContext = createContext({
  success: noop,
  error: noop,
  dismiss: noop
});

export function useToast() {
  return useContext(ToastContext);
}
