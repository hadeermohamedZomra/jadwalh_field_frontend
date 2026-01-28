# Next.js Routes

Next.js uses file-based routing. Routes are automatically created based on the file structure in the `app` directory.

## Current Routes

- `/` - Home page (app/page.tsx)
- `/about` - About page (app/about/page.tsx)
- `/contact` - Contact page (app/contact/page.tsx)

## Adding New Routes

To add a new route, create a new directory in the `app` folder with a `page.tsx` file:

```
app/
  new-route/
    page.tsx  -> Creates route at /new-route
```

## Dynamic Routes

For dynamic routes, use square brackets:

```
app/
  blog/
    [slug]/
      page.tsx  -> Creates route at /blog/:slug
```

## Route Groups

Use parentheses to create route groups (doesn't affect URL):

```
app/
  (marketing)/
    about/
      page.tsx  -> Still creates route at /about
```
