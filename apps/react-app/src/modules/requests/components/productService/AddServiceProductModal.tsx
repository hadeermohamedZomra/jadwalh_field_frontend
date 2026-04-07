/**
 * Re-export shim: keeps resolution stable for Vite HMR / cached URLs that still request
 * `AddServiceProductModal.tsx`. Implementation lives in `./AddServiceProductModal/`.
 */
export { AddServiceProductModal } from "./AddServiceProductModal/index";
export type {
  AddServiceProductInitialData,
  AddServiceProductModalProps,
} from "./AddServiceProductModal/index";
