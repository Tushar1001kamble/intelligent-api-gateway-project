import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '../../../test/utils'
import Button from '../Button'

describe('Button', () => {
  it('renders children correctly', () => {
    render(<Button>Click me</Button>)
    
    expect(screen.getByText('Click me')).toBeInTheDocument()
  })

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>Click me</Button>)
    
    fireEvent.click(screen.getByText('Click me'))
    
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('applies correct variant classes', () => {
    const { rerender } = render(<Button variant="primary">Primary</Button>)
    
    let button = screen.getByText('Primary')
    expect(button).toHaveClass('bg-blue-600', 'text-white')
    
    rerender(<Button variant="secondary">Secondary</Button>)
    button = screen.getByText('Secondary')
    expect(button).toHaveClass('bg-gray-100', 'text-gray-900')
    
    rerender(<Button variant="danger">Danger</Button>)
    button = screen.getByText('Danger')
    expect(button).toHaveClass('bg-red-600', 'text-white')
    
    rerender(<Button variant="ghost">Ghost</Button>)
    button = screen.getByText('Ghost')
    expect(button).toHaveClass('text-gray-700')
  })

  it('applies correct size classes', () => {
    const { rerender } = render(<Button size="sm">Small</Button>)
    
    let button = screen.getByText('Small')
    expect(button).toHaveClass('px-3', 'py-1.5', 'text-sm')
    
    rerender(<Button size="md">Medium</Button>)
    button = screen.getByText('Medium')
    expect(button).toHaveClass('px-4', 'py-2', 'text-sm')
    
    rerender(<Button size="lg">Large</Button>)
    button = screen.getByText('Large')
    expect(button).toHaveClass('px-6', 'py-3', 'text-base')
  })

  it('shows loading state correctly', () => {
    render(<Button loading>Loading</Button>)
    
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveClass('opacity-50', 'cursor-not-allowed')
    
    // Text should be invisible when loading
    const textSpan = screen.getByText('Loading')
    expect(textSpan).toHaveClass('invisible')
  })

  it('is disabled when disabled prop is true', () => {
    const handleClick = vi.fn()
    render(<Button disabled onClick={handleClick}>Disabled</Button>)
    
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveClass('opacity-50', 'cursor-not-allowed')
    
    fireEvent.click(button)
    expect(handleClick).not.toHaveBeenCalled()
  })

  it('renders icon in correct position', () => {
    const icon = <span data-testid="test-icon">🔥</span>
    
    const { rerender } = render(
      <Button icon={icon} iconPosition="left">With Icon</Button>
    )
    
    expect(screen.getByTestId('test-icon')).toBeInTheDocument()
    
    rerender(<Button icon={icon} iconPosition="right">With Icon</Button>)
    expect(screen.getByTestId('test-icon')).toBeInTheDocument()
  })

  it('applies custom className', () => {
    render(<Button className="custom-class">Custom</Button>)
    
    const button = screen.getByText('Custom')
    expect(button).toHaveClass('custom-class')
  })

  it('has correct button type', () => {
    const { rerender } = render(<Button type="submit">Submit</Button>)
    
    let button = screen.getByRole('button')
    expect(button).toHaveAttribute('type', 'submit')
    
    rerender(<Button type="reset">Reset</Button>)
    button = screen.getByRole('button')
    expect(button).toHaveAttribute('type', 'reset')
  })
})