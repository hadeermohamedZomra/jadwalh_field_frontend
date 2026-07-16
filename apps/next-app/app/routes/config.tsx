import type { RouteConfigMap } from './types'

export const routeConfig: RouteConfigMap = {
  home: {
    path: '/',
    privileges: true,
    to: () => '/',
    fullTitle: (t) => [{ name: t('nav.home') }],
    title: (t) => t('nav.home'),
    sidebarTitle: (t) => t('nav.home'),
    sideBarActiveState: 'home',
  },
  requests: {
    path: '/clienthub/requests',
    privileges: true,
    to: () => '/clienthub/requests',
    fullTitle: (t) => [{ name: t('requests.title') }],
    title: (t) => t('requests.title'),
    sidebarTitle: (t) => t('sidebar.requests'),
    sideBarActiveState: 'requests',
  },
  requestDetails: {
    path: '/clienthub/requests/:requestId',
    privileges: true,
    to: (props) => {
      const { requestId } = props || {}
      return `/clienthub/requests/${requestId}`
    },
    fullTitle: (t) => [{ name: t('requests.details.title') }],
    title: (t) => t('requests.details.title'),
    sidebarTitle: (t) => t('sidebar.requests'),
    sideBarActiveState: 'requests',
  },
  about: {
    path: '/',
    privileges: true,
    to: () => '/',
    fullTitle: (t) => [{ name: t('nav.home') }],
    title: (t) => t('nav.home'),
    sidebarTitle: (t) => t('nav.home'),
    sideBarActiveState: 'home',
  },
  quotes: {
    path: '/clienthub/quotes',
    privileges: true,
    to: () => '/clienthub/quotes',
    fullTitle: (t) => [{ name: t('nav.quotes') }],
    title: (t) => t('nav.quotes'),
    sidebarTitle: (t) => t('nav.quotes'),
    sideBarActiveState: 'quotes',
  },
  quoteDetails: {
    path: '/clienthub/quotes/:quoteId',
    privileges: true,
    to: (props) => {
      const { quoteId } = props || {}
      return `/clienthub/quotes/${quoteId}`
    },
    fullTitle: (t) => [{ name: t('quotes.details.title') }],
    title: (t) => t('quotes.details.title'),
    sidebarTitle: (t) => t('nav.quotes'),
    sideBarActiveState: 'quotes',
  },
  appointmentDetails: {
    path: '/clienthub/appointments/:appointmentId',
    privileges: true,
    to: (props) => {
      const { appointmentId } = props || {}
      return `/clienthub/appointments/${appointmentId}`
    },
    fullTitle: (t) => [{ name: t('appointments.details.title') }],
    title: (t) => t('appointments.details.title'),
    sidebarTitle: (t) => t('sidebar.appointments'),
    sideBarActiveState: 'appointments',
  },
  contact: {
    path: '/contact',
    privileges: true,
    to: () => '/contact',
    fullTitle: (t) => [{ name: t('nav.contact') }],
    title: (t) => t('nav.contact'),
    sidebarTitle: (t) => t('nav.contact'),
    sideBarActiveState: 'contact',
  },
  unauthorized: {
    path: '/unauthorized',
    privileges: true,
    to: () => '/unauthorized',
    fullTitle: (t) => [{ name: t('unauthorized.title') }],
    title: (t) => t('unauthorized.title'),
  },
  notFound: {
    path: '*',
    privileges: true,
    to: () => '/404',
    fullTitle: (t) => [{ name: t('page.notFound') }],
    title: (t) => t('page.notFound'),
  },
}