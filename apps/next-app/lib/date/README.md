# Date Utilities

This directory contains date utility functions using dayjs for Next.js.

## Features

- Date formatting with custom formats
- Relative time formatting ("2 hours ago")
- Date comparisons (isToday, isPast, isFuture)
- Date arithmetic (add, subtract)
- Date differences
- Locale support (English, Arabic)
- Timezone support

## Usage

### Basic Formatting

```tsx
import { formatDate, formatHumanDate, formatDateTime } from '@/lib/date'

const date = new Date()

formatDate(date) // "2024-01-15"
formatDate(date, 'DD/MM/YYYY') // "15/01/2024"
formatHumanDate(date) // "Jan 15, 2024"
formatDateTime(date) // "2024-01-15 14:30:00"
```

### Relative Time

```tsx
import { formatRelativeTime } from '@/lib/date'

const date = new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
formatRelativeTime(date) // "2 hours ago"
```

### Date Comparisons

```tsx
import { isToday, isPast, isFuture } from '@/lib/date'

isToday(date) // true/false
isPast(date) // true/false
isFuture(date) // true/false
```

### Date Arithmetic

```tsx
import { addTime, subtractTime, now } from '@/lib/date'

const tomorrow = addTime(now(), 1, 'day')
const lastWeek = subtractTime(now(), 1, 'week')
```

### Using with Hook (Client Components)

```tsx
'use client'

import { useDate } from '@/app/hooks/useDate'

export default function MyComponent() {
  const { formatDate, formatRelativeTime, isToday } = useDate()
  
  return (
    <div>
      <p>{formatDate(new Date())}</p>
      <p>{formatRelativeTime(someDate)}</p>
    </div>
  )
}
```

## Locale Support

The date utilities automatically sync with the app's locale (en/ar) through the `useDate` hook in client components.

## Available Functions

- `formatDate(date, format?)` - Format date with custom format
- `formatRelativeTime(date)` - Format as relative time
- `formatHumanDate(date)` - Format as human-readable
- `formatDateTime(date, format?)` - Format date and time
- `isToday(date)` - Check if date is today
- `isPast(date)` - Check if date is in the past
- `isFuture(date)` - Check if date is in the future
- `startOfDay(date?)` - Get start of day
- `endOfDay(date?)` - Get end of day
- `addTime(date, amount, unit)` - Add time to date
- `subtractTime(date, amount, unit)` - Subtract time from date
- `getDifference(date1, date2, unit?)` - Get difference between dates
- `isDateBetween(date, start, end)` - Check if date is between two dates
- `now()` - Get current date/time
- `parseDate(date)` - Parse date string
