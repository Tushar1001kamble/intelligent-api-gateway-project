import { describe, it, expect } from 'vitest'
import { render, screen } from '../../../test/utils'
import HealthStatusBadge from '../HealthStatusBadge'

describe('HealthStatusBadge', () => {
  it('renders healthy status correctly', () => {
    render(<HealthStatusBadge status="healthy" size="md" />)
    
    const badge = screen.getByText('Healthy')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass('bg-green-100', 'text-green-800')
  })

  it('renders warning status correctly', () => {
    render(<HealthStatusBadge status="warning" size="md" />)
    
    const badge = screen.getByText('Warning')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass('bg-yellow-100', 'text-yellow-800')
  })

  it('renders critical status correctly', () => {
    render(<HealthStatusBadge status="critical" size="md" />)
    
    const badge = screen.getByText('Critical')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass('bg-red-100', 'text-red-800')
  })

  it('applies correct size classes', () => {
    const { rerender } = render(<HealthStatusBadge status="healthy" size="sm" />)
    
    let badge = screen.getByText('Healthy')
    expect(badge).toHaveClass('px-2', 'py-1', 'text-xs')
    
    rerender(<HealthStatusBadge status="healthy" size="md" />)
    badge = screen.getByText('Healthy')
    expect(badge).toHaveClass('px-3', 'py-1', 'text-sm')
    
    rerender(<HealthStatusBadge status="healthy" size="lg" />)
    badge = screen.getByText('Healthy')
    expect(badge).toHaveClass('px-4', 'py-2', 'text-base')
  })

  it('has correct base styling', () => {
    render(<HealthStatusBadge status="healthy" size="md" />)
    
    const badge = screen.getByText('Healthy')
    expect(badge).toHaveClass('inline-flex', 'items-center', 'rounded-full', 'font-medium')
  })
})