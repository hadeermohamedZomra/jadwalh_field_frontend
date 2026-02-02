import type { RouteConfigMap } from './types'
import Home from '../pages/Home'
import NotFound from '../pages/NotFound'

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
