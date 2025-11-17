import { describe, it, expect } from 'vitest'
import { render, screen } from '../../test/utils'
import Overview from '../Overview'

describe('Overview', () => {
  it('renders page title and description', () => {
    render(<Overview />)
    
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('System-wide metrics and alerts for the Intelligent API Gateway')).toBeInTheDocument()
  })

  it('renders all KPI cards', () => {
    render(<Overview />)
    
    expect(screen.getByText('Total Requests')).toBeInTheDocument()
    expect(screen.getByText('12,345')).toBeInTheDocument()
    
    expect(screen.getByText('Avg Response Time')).toBeInTheDocument()
    expect(screen.getByText('245ms')).toBeInTheDocument()
    
    expect(screen.getByText('Success Rate')).toBeInTheDocument()
    expect(screen.getByText('99.2%')).toBeInTheDocument()
    
    expect(screen.getByText('Active Services')).toBeInTheDocument()
    expect(screen.getByText('5/5')).toBeInTheDocument()
  })

  it('renders traffic overview section', () => {
    render(<Overview />)
    
    expect(screen.getByText('Traffic Overview')).toBeInTheDocument()
    expect(screen.getByText('Traffic chart will be implemented in future tasks')).toBeInTheDocument()
  })

  it('has correct grid layout for KPI cards', () => {
    render(<Overview />)
    
    const gridContainer = screen.getByText('Total Requests').closest('.grid')
    expect(gridContainer).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-4', 'gap-6')
  })

  it('renders SVG icons for each KPI card', () => {
    render(<Overview />)
    
    // SVG elements don't have img role by default, let's check for svg elements
    const container = screen.getByText('Total Requests').closest('.grid')
    const svgElements = container?.querySelectorAll('svg')
    expect(svgElements).toHaveLength(4)
  })

  it('has correct styling for cards', () => {
    render(<Overview />)
    
    const firstCard = screen.getByText('Total Requests').closest('.bg-white')
    expect(firstCard).toHaveClass('bg-white', 'overflow-hidden', 'shadow', 'rounded-lg')
  })
})