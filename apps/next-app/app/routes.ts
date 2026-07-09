export const routes = {
  home: '/',
  about: '/about',
  contact: '/contact',
  requests: '/clienthub/requests',
  quotes: '/clienthub/quotes',
  invoices: '/clienthub/invoices',
  appointments: '/clienthub/appointments',
} as const

export type Route = typeof routes[keyof typeof routes]