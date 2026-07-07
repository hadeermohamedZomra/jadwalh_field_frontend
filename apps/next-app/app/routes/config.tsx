import type { RouteConfigMap } from './types'
import type { Locale } from '../../i18n'

export const routeConfig: RouteConfigMap = {
  home: {
    path: '/',
    localePath: (locale: Locale) => `/${locale}`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}` : '/'
    },
    fullTitle: (t: any) => [{ name: t('nav.home') }],
    title: (t: any) => t('nav.home'),
    sidebarTitle: (t: any) => t('nav.home'),
    sideBarActiveState: 'home',
  },
  requests: {
    path: '/requests',
    localePath: (locale: Locale) => `/${locale}/requests`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}/requests` : '/requests'
    },
    fullTitle: (t: any) => [{ name: t('requests.title') }],
    title: (t: any) => t('requests.title'),
    sidebarTitle: (t: any) => t('sidebar.requests'),
    sideBarActiveState: 'requests',
  },
  requestDetails: {
    path: '/requests/:requestId',
    localePath: (locale: Locale) => `/${locale}/requests/:requestId`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      const { requestId } = props || {}
      return locale ? `/${locale}/requests/${requestId}` : `/requests/${requestId}`
    },
    fullTitle: (t: any) => [{ name: t('requests.details.title') }],
    title: (t: any) => t('requests.details.title'),
    sidebarTitle: (t: any) => t('sidebar.requests'),
    sideBarActiveState: 'requests',
  },
  about: {
    path: '/',
    localePath: (locale: Locale) => `/${locale}`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}` : '/'
    },
    fullTitle: (t: any) => [{ name: t('nav.home') }],
    title: (t: any) => t('nav.home'),
    sidebarTitle: (t: any) => t('nav.home'),
    sideBarActiveState: 'home',
  },
  
  quotes: {
    path: '/quotes',
    localePath: (locale: Locale) => `/${locale}/quotes`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}/quotes` : '/quotes'
    },
    fullTitle: (t: any) => [{ name: t('nav.quotes') }],
    title: (t: any) => t('nav.quotes'),
    sidebarTitle: (t: any) => t('nav.quotes'),
    sideBarActiveState: 'quotes',
  },
  contact: {
    path: '/contact',
    localePath: (locale: Locale) => `/${locale}/contact`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}/contact` : '/contact'
    },
    fullTitle: (t: any) => [{ name: t('nav.contact') }],
    title: (t: any) => t('nav.contact'),
    sidebarTitle: (t: any) => t('nav.contact'),
    sideBarActiveState: 'contact',
  },
  notFound: {
    path: '*',
    localePath: (locale: Locale) => `/${locale}/404`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}/404` : '/404'
    },
    fullTitle: (t: any) => [{ name: t('page.notFound') }],
    title: (t: any) => t('page.notFound'),
  },
}
