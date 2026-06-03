import { QueryClient } from '@tanstack/react-query'

/** Single client for the app; provided at root in `main.tsx` so all routes/hooks share one context (avoids “No QueryClient” when Vite pre-bundles duplicate `@tanstack/react-query`). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
})
