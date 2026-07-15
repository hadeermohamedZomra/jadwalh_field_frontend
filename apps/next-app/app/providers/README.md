# Providers

This directory contains all the root-level providers for the Next.js application.

## Available Providers

### 1. TranslationsProvider
- Handled by `LangContext` with `localStorage`-based language (`lang` key)
- Supports multiple locales: `en`, `ar`
- Messages are stored in `messages/*.json` files

**Usage:**
```tsx
import { useTranslations } from '@/app/contexts/TranslationsProvider'

export default function MyPage() {
  const t = useTranslations()
  return <h1>{t('app.title')}</h1>
}
```

### 2. QueryProvider (`QueryProvider.tsx`)
- Provides React Query (TanStack Query) for data fetching
- Configured with sensible defaults:
  - No refetch on window focus
  - Retry once on failure
  - 5-minute stale time

**Usage:**
```tsx
'use client'

import { useQuery } from '@tanstack/react-query'

export default function MyComponent() {
  const { data, isLoading } = useQuery({
    queryKey: ['myData'],
    queryFn: fetchMyData,
  })
  // ...
}
```

### 3. SyncfusionProvider (`SyncfusionProvider.tsx`)
- Provides Syncfusion UI components
- Imports all necessary CSS styles for Syncfusion components
- Required for using any Syncfusion components
- Marked as `'use client'` for Next.js App Router

**Usage:**
```tsx
'use client'

import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import { GridComponent } from '@syncfusion/ej2-react-grids'

export default function MyComponent() {
  return (
    <>
      <ButtonComponent>Click Me</ButtonComponent>
      <DatePickerComponent placeholder="Select date" />
      <GridComponent dataSource={data} />
    </>
  )
}
```

### 4. Providers (`index.tsx`)
- Combines all providers
- Note: TranslationsProvider is handled by LangContext with localStorage

## Internationalization Setup

- **Messages**: Stored in `messages/*.json`
- **Language source**: `localStorage.getItem('clienthubLang')` — default `'ar'`
- **RTL/LTR**: Handled by `LangContext` via `document.documentElement.dir`
- **No URL prefix**: Routes use fixed paths (`/clienthub/...`, `/login`)

## Adding New Providers

To add a new provider:

1. Create a new provider component in this directory (mark with `'use client'` if needed)
2. Import and add it to `providers/index.tsx`
3. Ensure client-side providers are marked with `'use client'`