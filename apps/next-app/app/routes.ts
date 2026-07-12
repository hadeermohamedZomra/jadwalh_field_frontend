export const routes = {
  home: '/',
  unauthorized: '/unauthorized',
  requests: '/clienthub/requests',
  quotes: '/clienthub/quotes',
  invoices: '/clienthub/invoices',
  appointments: '/clienthub/appointments',
} as const

export type Route = typeof routes[keyof typeof routes]