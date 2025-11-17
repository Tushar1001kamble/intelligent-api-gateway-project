import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '../../../test/utils'
import Layout from '../Layout'

// Mock the child components
vi.mock('../Sidebar', () => ({
  default: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => (
    <div data-testid="sidebar" data-open={isOpen}>
      <button onClick={onClose} data-testid="close-sidebar">Close</button>
    </div>
  ),
}))

vi.mock('../Topbar', () => ({
  default: ({ onMenuClick }: { onMenuClick: () => void }) => (
    <div data-testid="topbar">
      <button onClick={onMenuClick} data-testid="menu-button">Menu</button>
    </div>
  ),
}))

describe('Layout', () => {
  it('renders layout structure correctly', () => {
    render(<Layout />)
    
    expect(screen.getByTestId('sidebar')).toBeInTheDocument()
    expect(screen.getByTestId('topbar')).toBeInTheDocument()
    expect(screen.getByTestId('outlet')).toBeInTheDocument()
  })

  it('opens sidebar when menu button is clicked', () => {
    render(<Layout />)
    
    const menuButton = screen.getByTestId('menu-button')
    const sidebar = screen.getByTestId('sidebar')
    
    expect(sidebar).toHaveAttribute('data-open', 'false')
    
    fireEvent.click(menuButton)
    
    expect(sidebar).toHaveAttribute('data-open', 'true')
  })

  it('closes sidebar when close button is clicked', () => {
    render(<Layout />)
    
    const menuButton = screen.getByTestId('menu-button')
    const closeButton = screen.getByTestId('close-sidebar')
    const sidebar = screen.getByTestId('sidebar')
    
    // Open sidebar first
    fireEvent.click(menuButton)
    expect(sidebar).toHaveAttribute('data-open', 'true')
    
    // Close sidebar
    fireEvent.click(closeButton)
    expect(sidebar).toHaveAttribute('data-open', 'false')
  })

  it('has correct CSS classes for responsive design', () => {
    render(<Layout />)
    
    const mainContainer = screen.getByRole('main')
    expect(mainContainer).toHaveClass('flex-1', 'overflow-x-hidden', 'overflow-y-auto', 'bg-gray-50', 'p-6')
  })
})