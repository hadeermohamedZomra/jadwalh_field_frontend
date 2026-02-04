import { createBrowserRouter } from 'react-router-dom'
import Layout from '../components/Layout'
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
      {
        path: routeConfig.users.path,
        element: routeConfig.users.component,
      },
      {
        path: routeConfig.usersAdd.path,
        element: routeConfig.usersAdd.component,
      },
      {
        path: routeConfig.usersEdit.path,
        element: routeConfig.usersEdit.component,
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
