import { useState } from 'react'
import { Button, Card, CardHeader, CardTitle, CardBody, CardFooter, Container, Input, TextArea } from './styled'

export function StyledComponentsExample() {
  const [inputValue, setInputValue] = useState('')
  const [textareaValue, setTextareaValue] = useState('')

  return (
    <Container maxWidth="lg" padding>
      <h1>Styled Components Example</h1>

      <Card style={{ marginBottom: '2rem' }}>
        <CardHeader>
          <CardTitle>Buttons</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="success">Success</Button>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button fullWidth>Full Width</Button>
            <Button disabled>Disabled</Button>
          </div>
        </CardBody>
      </Card>

      <Card style={{ marginBottom: '2rem' }}>
        <CardHeader>
          <CardTitle>Inputs</CardTitle>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <Input
              placeholder="Enter text..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              fullWidth
            />
            <Input
              placeholder="Error state"
              error
              fullWidth
            />
            <Input
              placeholder="Disabled input"
              disabled
              fullWidth
            />
            <TextArea
              placeholder="Enter message..."
              value={textareaValue}
              onChange={(e) => setTextareaValue(e.target.value)}
              fullWidth
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Card Component</CardTitle>
        </CardHeader>
        <CardBody>
          <p>This is a card body with some content. You can use styled components to create beautiful, reusable UI elements.</p>
        </CardBody>
        <CardFooter>
          <Button variant="primary">Action</Button>
        </CardFooter>
      </Card>
    </Container>
  )
}
