import type { RouteConfigMap } from './types'
import Home from '../pages/Home'
import About from '../pages/About'
import Contact from '../pages/Contact'
import NotFound from '../pages/NotFound'
import EventOneToOne from '../pages/EventOneToOne'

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
  about: {
    component: <About />,
    path: 'about',
    privileges: true,
    to: () => '/about',
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: 'nav.about' }) }],
    title: (intl) => intl.formatMessage({ id: 'nav.about' }),
    sidebarTitle: (intl) => intl.formatMessage({ id: 'nav.about' }),
    sideBarActiveState: 'about',
  },
  contact: {
    component: <Contact />,
    path: 'contact',
    privileges: true,
    to: () => '/contact',
    fullTitle: (intl) => [{ name: intl.formatMessage({ id: 'nav.contact' }) }],
    title: (intl) => intl.formatMessage({ id: 'nav.contact' }),
    sidebarTitle: (intl) => intl.formatMessage({ id: 'nav.contact' }),
    sideBarActiveState: 'contact',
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
