import { describe, it, expect } from 'vitest'
import { render, screen } from '../../../test/utils'
import LoadingSpinner, { SkeletonLoader, CardSkeleton, TableSkeleton } from '../LoadingSpinner'

describe('LoadingSpinner', () => {
  it('renders spinner with correct size classes', () => {
    const { rerender } = render(<LoadingSpinner size="sm" />)
    
    let spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('w-4', 'h-4')
    
    rerender(<LoadingSpinner size="md" />)
    spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('w-8', 'h-8')
    
    rerender(<LoadingSpinner size="lg" />)
    spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('w-12', 'h-12')
  })

  it('applies correct color classes', () => {
    const { rerender } = render(<LoadingSpinner color="blue" />)
    
    let spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('text-blue-500')
    
    rerender(<LoadingSpinner color="red" />)
    spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('text-red-500')
    
    rerender(<LoadingSpinner color="white" />)
    spinner = screen.getByRole('img', { hidden: true })
    expect(spinner).toHaveClass('text-white')
  })

  it('displays text when provided', () => {
    render(<LoadingSpinner text="Loading data..." />)
    
    expect(screen.getByText('Loading data...')).toBeInTheDocument()
  })

  it('renders fullscreen overlay when fullScreen is true', () => {
    render(<LoadingSpinner fullScreen text="Loading..." />)
    
    const overlay = screen.getByText('Loading...').closest('.fixed')
    expect(overlay).toHaveClass('fixed', 'inset-0', 'bg-white', 'bg-opacity-80', 'z-50')
  })

  it('applies custom className', () => {
    render(<LoadingSpinner className="custom-spinner" />)
    
    const container = screen.getByRole('img', { hidden: true }).closest('.custom-spinner')
    expect(container).toBeInTheDocument()
  })
})

describe('SkeletonLoader', () => {
  it('renders correct number of skeleton lines', () => {
    render(<SkeletonLoader lines={5} />)
    
    const skeletonLines = screen.getAllByRole('generic').filter(el => 
      el.className.includes('bg-gray-200')
    )
    expect(skeletonLines).toHaveLength(5)
  })

  it('makes last line shorter', () => {
    render(<SkeletonLoader lines={3} />)
    
    const skeletonLines = screen.getAllByRole('generic').filter(el => 
      el.className.includes('bg-gray-200')
    )
    
    // Last line should have w-3/4 class
    expect(skeletonLines[2]).toHaveClass('w-3/4')
    // Other lines should have w-full class
    expect(skeletonLines[0]).toHaveClass('w-full')
    expect(skeletonLines[1]).toHaveClass('w-full')
  })

  it('applies custom className', () => {
    render(<SkeletonLoader className="custom-skeleton" />)
    
    const container = screen.getByRole('generic')
    expect(container).toHaveClass('custom-skeleton')
  })
})

describe('CardSkeleton', () => {
  it('renders card skeleton structure', () => {
    render(<CardSkeleton />)
    
    const card = screen.getByRole('generic')
    expect(card).toHaveClass('bg-white', 'rounded-lg', 'shadow-md', 'p-6')
  })

  it('applies custom className', () => {
    render(<CardSkeleton className="custom-card" />)
    
    const card = screen.getByRole('generic')
    expect(card).toHaveClass('custom-card')
  })
})

describe('TableSkeleton', () => {
  it('renders table skeleton with correct structure', () => {
    render(<TableSkeleton rows={3} columns={4} />)
    
    const table = screen.getByRole('generic')
    expect(table).toHaveClass('bg-white', 'rounded-lg', 'shadow-md', 'overflow-hidden')
  })

  it('applies custom className', () => {
    render(<TableSkeleton className="custom-table" />)
    
    const table = screen.getByRole('generic')
    expect(table).toHaveClass('custom-table')
  })
})