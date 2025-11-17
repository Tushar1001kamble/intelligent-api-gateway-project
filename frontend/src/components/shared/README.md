# Shared UI Components

This directory contains reusable UI components for the API Manager Dashboard.

## Components

### KPICard
Displays key performance indicators with optional trend information.

```jsx
import { KPICard } from '../components/shared';

<KPICard 
  title="Total Requests" 
  value="1,234" 
  unit="req/s"
  trend="+12%"
  trendDirection="up"
  loading={false}
/>
```

### Chart
Wrapper component for Recharts with consistent styling.

```jsx
import { Chart } from '../components/shared';

const data = [
  { time: '10:00', requests: 120 },
  { time: '10:05', requests: 150 },
  { time: '10:10', requests: 180 },
];

<Chart 
  type="line"
  data={data}
  xKey="time"
  yKey="requests"
  title="Requests Over Time"
  height={300}
  color="#3B82F6"
/>
```

### Table
Data table with sorting, pagination, and filtering.

```jsx
import { Table } from '../components/shared';

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status', render: (value) => (
    <span className={`px-2 py-1 rounded ${value === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
      {value}
    </span>
  )},
];

<Table 
  data={tableData}
  columns={columns}
  sortable={true}
  paginated={true}
  pageSize={10}
  onRowClick={(row) => console.log('Clicked:', row)}
/>
```

### Modal
Overlay component for detailed views and confirmations.

```jsx
import { Modal, ConfirmModal, InfoModal } from '../components/shared';

// Basic Modal
<Modal 
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Modal Title"
  size="md"
>
  <p>Modal content goes here</p>
</Modal>

// Confirmation Modal
<ConfirmModal
  isOpen={showConfirm}
  onClose={() => setShowConfirm(false)}
  onConfirm={handleDelete}
  title="Delete Item"
  message="Are you sure you want to delete this item?"
  confirmText="Delete"
  loading={deleting}
/>
```

### AlertBox
Notification component for system alerts.

```jsx
import { AlertBox, AlertNotification } from '../components/shared';

<AlertBox 
  type="success"
  title="Success!"
  message="Operation completed successfully"
  onClose={() => {}}
  autoClose={true}
/>

// For toast-style notifications
<AlertNotification 
  alerts={alerts}
  onRemove={removeAlert}
  position="top-right"
/>
```

### LoadingSpinner
Loading state indicators and skeleton loaders.

```jsx
import { LoadingSpinner, SkeletonLoader, CardSkeleton, LoadingButton } from '../components/shared';

// Basic spinner
<LoadingSpinner size="md" color="blue" text="Loading..." />

// Full screen loading
<LoadingSpinner fullScreen={true} text="Please wait..." />

// Skeleton loaders
<SkeletonLoader lines={3} />
<CardSkeleton />

// Loading button
<LoadingButton 
  loading={isSubmitting}
  onClick={handleSubmit}
  className="bg-blue-500 text-white px-4 py-2 rounded"
>
  Submit
</LoadingButton>
```

## API Utilities

The enhanced API utility provides:

- Automatic retry with exponential backoff
- Request/response interceptors
- Error handling and standardization
- Pre-configured endpoints
- Utility functions

```jsx
import api, { apiMethods, apiUtils } from '../utils/api';

// Using pre-configured methods
const metrics = await apiMethods.getOverviewMetrics();
const requests = await apiMethods.getRequests({ page: 1, limit: 10 });

// Using utility functions
if (apiUtils.isNetworkError(error)) {
  // Handle network error
}

const errorMessage = apiUtils.formatErrorMessage(error);
```

## Usage Guidelines

1. **Consistency**: Use these shared components throughout the application for consistent UI/UX
2. **Props**: All components accept className prop for custom styling
3. **Loading States**: Most components have built-in loading states
4. **Accessibility**: Components follow accessibility best practices
5. **Testing**: All components are tested and can be imported for testing other components

## Styling

Components use TailwindCSS classes and follow the design system:
- Primary color: Blue (#3B82F6)
- Success: Green (#10B981)
- Warning: Yellow (#F59E0B)
- Error: Red (#EF4444)
- Gray scale for neutral elements