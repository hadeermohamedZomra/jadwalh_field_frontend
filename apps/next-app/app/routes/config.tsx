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
  about: {
    path: '/about',
    localePath: (locale: Locale) => `/${locale}/about`,
    privileges: true,
    to: (props?: any, locale?: Locale) => {
      return locale ? `/${locale}/about` : '/about'
    },
    fullTitle: (t: any) => [{ name: t('nav.about') }],
    title: (t: any) => t('nav.about'),
    sidebarTitle: (t: any) => t('nav.about'),
    sideBarActiveState: 'about',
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
