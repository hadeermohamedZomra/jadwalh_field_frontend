export type AppToastVariant = 'success' | 'error'

export interface AppToastPayload {
  message: string
  variant: AppToastVariant
}

type ToastHandler = (payload: AppToastPayload) => void

let activeToastHandler: ToastHandler | null = null

function normalizeMessage(message: unknown): string {
  if (typeof message === 'string') return message
  if (message == null) return ''
  return String(message)
}

function emitToast(payload: AppToastPayload) {
  activeToastHandler?.(payload)
}

export function registerToastHandler(handler: ToastHandler) {
  activeToastHandler = handler
  return () => {
    if (activeToastHandler === handler) {
      activeToastHandler = null
    }
  }
}

export const toast = {
  success(message: unknown) {
    emitToast({ message: normalizeMessage(message), variant: 'success' })
  },
  error(message: unknown) {
    emitToast({ message: normalizeMessage(message), variant: 'error' })
  },
  failure(message: unknown) {
    emitToast({ message: normalizeMessage(message), variant: 'error' })
  },
}
