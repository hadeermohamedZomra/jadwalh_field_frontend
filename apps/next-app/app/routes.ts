/**
 * Routes Configuration for Next.js App
 * 
 * Next.js uses file-based routing. This file serves as a reference
 * for all available routes in the application.
 * 
 * Routes are defined by the file structure in the `app` directory:
 * - app/page.tsx -> /
 * - app/about/page.tsx -> /about
 * - app/contact/page.tsx -> /contact
 * - app/blog/[slug]/page.tsx -> /blog/:slug (dynamic route)
 */

export const routes = {
  home: '/',
  about: '/about',
  contact: '/contact',
  blog: '/blog',
  // Add more routes as needed
} as const

export type Route = typeof routes[keyof typeof routes]
