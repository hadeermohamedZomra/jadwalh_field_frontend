import { createBrowserRouter } from 'react-router-dom'
import Layout from '../components/Layout'
import SettingsLayout from '../components/SettingsLayout'
import { routeConfig } from './config'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: routeConfig.home.component,
      },
    ],
  },
  {
    path: routeConfig.settings.path,
    element: <SettingsLayout />,
    children: [
      {
        index: true,
        element: routeConfig.settings.component,
      },
    ],
  },
  {
    path: routeConfig.notFound.path,
    element: routeConfig.notFound.component,
  },
])

// Export route config and utilities for use in components
export { routeConfig } from './config'
export { generateRouteUrl, getRoute } from './utils'
export type { RouteConfig, RouteConfigMap } from './types'
