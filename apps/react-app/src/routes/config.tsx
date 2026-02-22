import type { RouteConfigMap } from './types'
import Home from '../pages/Home'
import { SettingsPage } from '../modules/settings'
import { ClientsPage, ClientDetailsPage } from '../modules/clients'
import NotFound from '../modules/notFound'

export const routeConfig: RouteConfigMap = {
  home: {
    component: <Home />,
    path: '/',
    privileges: true,
    to: () => '/',
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: 'nav.home' }) }],
    title: (intl) => intl.formatMessage({ id: 'nav.home' }),
    sidebarTitle: (intl) => intl.formatMessage({ id: 'nav.home' }),
    sideBarActiveState: 'home',
  },
  clients: {
    component: <ClientsPage />,
    path: '/clients',
    privileges: true,
    to: () => '/clients',
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: 'clients.title' }) }],
    title: (intl) => intl.formatMessage({ id: 'clients.title' }),
    sidebarTitle: (intl) => intl.formatMessage({ id: 'sidebar.clients' }),
    sideBarActiveState: 'clients',
  },
  clientDetails: {
    component: <ClientDetailsPage />,
    path: '/clients/:clientId',
    privileges: true,
    to: (id: string) => `/clients/${id}`,
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: 'clients.title' }) },
      { name: intl.formatMessage({ id: 'client.details.title' }) },
    ],
    title: (intl) => intl.formatMessage({ id: 'client.details.title' }),
  },
  settings: {
    component: <SettingsPage />,
    path: '/settings',
    privileges: true,
    to: () => '/settings',
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: 'page.settings' }) },
    ],
    title: (intl) => intl.formatMessage({ id: 'page.settings' }),
  },
  notFound: {
    component: <NotFound />,
    path: '*',
    privileges: true,
    to: () => '/404',
    fullTitle: (intl) => [
      { name: intl.formatMessage({ id: 'page.notFound' }) },
    ],
    title: (intl) => intl.formatMessage({ id: 'page.notFound' }),
  },
}
