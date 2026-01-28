# Styled Components

This directory contains reusable styled components built with styled-components.

## Available Components

### Button

A customizable button component with variants and sizes.

```tsx
import { Button } from './styled'

<Button variant="primary" size="md">Click Me</Button>
<Button variant="secondary" size="lg" fullWidth>Full Width</Button>
<Button variant="danger" disabled>Disabled</Button>
```

**Props:**
- `variant`: 'primary' | 'secondary' | 'danger' | 'success'
- `size`: 'sm' | 'md' | 'lg'
- `fullWidth`: boolean

### Card

A card component with header, body, and footer sections.

```tsx
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from './styled'

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
  </CardHeader>
  <CardBody>
    Card content goes here
  </CardBody>
  <CardFooter>
    Footer content
  </CardFooter>
</Card>
```

### Container

A responsive container component with max-width constraints.

```tsx
import { Container } from './styled'

<Container maxWidth="lg" padding>
  Content here
</Container>
```

**Props:**
- `maxWidth`: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
- `padding`: boolean

### Input & TextArea

Form input components with error states.

```tsx
import { Input, TextArea } from './styled'

<Input placeholder="Enter text" fullWidth />
<Input error placeholder="Error state" />
<TextArea placeholder="Enter message" fullWidth />
```

**Props:**
- `error`: boolean
- `fullWidth`: boolean

## Creating New Styled Components

```tsx
import styled from 'styled-components'

export const MyComponent = styled.div`
  padding: ${({ theme }) => theme.spacing.md};
  background-color: ${({ theme }) => theme.colors.white};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  
  &:hover {
    background-color: ${({ theme }) => theme.colors.gray[100]};
  }
`
```

## Best Practices

1. Always use theme values instead of hardcoded values
2. Use TypeScript interfaces for component props
3. Export components from `index.ts` for easy imports
4. Follow the existing naming conventions
