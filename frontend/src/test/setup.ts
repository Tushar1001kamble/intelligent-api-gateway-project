import '@testing-library/jest-dom'
import React from 'react'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'
import { vi } from 'vitest'

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => React.createElement('div', props, children),
    button: ({ children, ...props }: any) => React.createElement('button', props, children),
    span: ({ children, ...props }: any) => React.createElement('span', props, children),
  },
  AnimatePresence: ({ children }: any) => children,
}))

// Mock react-router-dom
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/' }),
  Outlet: () => React.createElement('div', { 'data-testid': 'outlet' }, 'Outlet'),
  Link: ({ children, to, ...props }: any) => React.createElement('a', { href: to, ...props }, children),
  BrowserRouter: ({ children }: any) => React.createElement('div', { 'data-testid': 'router' }, children),
}))

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
  },
  Toaster: () => React.createElement('div', { 'data-testid': 'toaster' }, 'Toaster'),
}))

// Global test utilities
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})