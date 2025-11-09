# Stock Candle Data Viewer - Design Guidelines

## Design Approach
**System-Based Approach**: Material Design with influences from modern financial platforms (TradingView, Robinhood)
- Prioritize data clarity and quick scanning
- Clean, professional aesthetic for financial data
- Emphasis on usability and efficient data querying

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 for consistency
- Component padding: p-6
- Section spacing: space-y-8
- Form element gaps: gap-4
- Card spacing: p-8

**Grid Structure**:
- Single-column layout optimized for data entry workflow
- Maximum content width: max-w-4xl centered
- Full-width data display cards below query form

## Typography Hierarchy

**Font Families**: 
- Primary: Inter (Google Fonts) - clean, modern, excellent for financial data
- Monospace: JetBrains Mono - for numerical values and timestamps

**Type Scale**:
- Page title: text-3xl font-bold
- Section headers: text-xl font-semibold
- Labels: text-sm font-medium uppercase tracking-wide
- Data values: text-2xl font-mono font-bold
- Metadata: text-sm
- Helper text: text-xs

## Component Library

### Query Form Panel
- Elevated card container with rounded corners (rounded-lg)
- Form organized in logical flow: Symbol → Date → Candle Number → Resolution
- Each input group with label above, helper text below
- Responsive grid: grid-cols-1 md:grid-cols-2 gap-6 for inputs

### Stock Symbol Selector
- Searchable dropdown with autocomplete
- Display format: "NSE:SYMBOL-EQ" with full company name as subtitle
- Recent selections saved at top
- List max height with scroll: max-h-64

### Date Picker
- Calendar interface with month/year navigation
- Trading days highlighted differently from weekends/holidays
- Quick select options: "Today", "Yesterday", "Last Trading Day"

### Candle Number Input
- Dual interface: Range slider (1-75) + direct number input
- Real-time time calculation display below slider
- Visual tick marks at key intervals (market open, noon, close)
- Label shows: "Candle 75 = 15:25:00"

### Resolution Selector
- Radio button group with clear visual states
- Options: 5m, 15m, 30m, 1h displayed horizontally
- Market open time input adjacent (default 09:15)

### Query Button
- Full-width or prominent placement
- Large touch target: py-3 px-8
- Loading state with spinner

### Candle Data Display Card
- Prominent elevated card (shadow-lg)
- Two-column layout on desktop: OHLCV data | Metadata
- OHLC values displayed as large monospace numbers
- Volume with thousand separators
- Timestamp prominently displayed at top
- Visual indicators: High (↑) Low (↓) symbols

### Data Point Layout:
```
Symbol & Time (header)
─────────────────
Open: [value]    Close: [value]
High: [value]    Low: [value]
Volume: [formatted number]
```

### Error States
- Inline error messages below relevant inputs
- "Not Found" state: centered empty state with retry suggestion
- Network error: banner at top with retry action

### Empty State (Initial)
- Centered illustration or icon
- Clear call-to-action text: "Select a stock and date to view candle data"
- Example query suggestion

## Accessibility
- All form inputs with proper labels and aria-labels
- Focus visible states on all interactive elements
- Keyboard navigation through entire form flow
- Error announcements for screen readers
- Sufficient contrast ratios for all text (especially financial data)

## Interaction Patterns
- Auto-calculate target time on any input change
- Debounced search in symbol selector (300ms)
- Form validation before API call
- Optimistic UI: show loading state immediately
- Success feedback: subtle highlight animation on data card

## Responsive Behavior
- Mobile: Single column, stacked form inputs, full-width cards
- Tablet: 2-column form grid, full-width data display
- Desktop: Centered layout with generous whitespace, max-w-4xl

## Data Visualization
- Monospace alignment for numerical columns
- Thousand separators in volume (3,416,444)
- Decimal precision: Price (2 decimals), Volume (0 decimals)
- Timestamp in readable format: "2025-09-30 15:25:00"

## Performance Considerations
- Lazy load symbol dropdown list
- Cache recent queries in localStorage
- Minimize re-renders during slider interaction
- Preload common symbols

This design emphasizes clarity, professional presentation of financial data, and an efficient workflow for querying specific candles with minimal friction.