import { useIntl } from 'react-intl'
import { routeConfig, generateRouteUrl, getRoute } from '../routes'
import type { RouteConfig } from '../routes/types'

/**
 * Custom hook for route utilities
 */
export function useRoute() {
  const intl = useIntl()

  const getRouteTitle = (key: string): string => {
    const route = getRoute(key, routeConfig)
    return route?.title ? route.title(intl) : ''
  }

  const getRouteFullTitle = (key: string): Array<{ name: string }> => {
    const route = getRoute(key, routeConfig)
    return route?.fullTitle ? route.fullTitle(intl) : []
  }

  const getRouteSidebarTitle = (key: string): string => {
    const route = getRoute(key, routeConfig)
    return route?.sidebarTitle ? route.sidebarTitle(intl) : ''
  }

  const getRouteUrl = (key: string, props?: any): string => {
    return generateRouteUrl(key, props, routeConfig)
  }

  const getRouteConfig = (key: string): RouteConfig | undefined => {
    return getRoute(key, routeConfig)
  }

  return {
    getRouteTitle,
    getRouteFullTitle,
    getRouteSidebarTitle,
    getRouteUrl,
    getRouteConfig,
    routeConfig,
  }
}
