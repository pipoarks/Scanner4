# Stock Candle Data Viewer

## Overview

A stock market candle data viewer application that enables users to query and visualize NSE (National Stock Exchange) stock candle data. The application provides precise time-based lookups for OHLCV (Open, High, Low, Close, Volume) data for any trading session. Users can select stocks, dates, candle numbers (representing specific time intervals from market open), and resolutions to retrieve historical market data.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React with TypeScript for type safety and component-based development
- Vite as the build tool and development server for fast HMR (Hot Module Replacement)
- Wouter for lightweight client-side routing

**UI Component System**
- shadcn/ui component library (New York style) for pre-built, accessible components
- Radix UI primitives as the foundation for complex components (dialogs, popovers, select menus, etc.)
- Tailwind CSS for utility-first styling with custom design tokens
- Class Variance Authority (CVA) for variant-based component styling

**Design System**
- Material Design influences combined with modern financial platform aesthetics (TradingView, Robinhood)
- Custom typography: Inter for UI text, JetBrains Mono for numerical/financial data
- Consistent spacing using Tailwind units (2, 4, 6, 8)
- Single-column layout optimized for data entry workflow with max-width constraints
- Light/dark theme support with CSS custom properties

**State Management**
- TanStack Query (React Query) for server state management, caching, and data fetching
- Local component state with React hooks for UI interactions
- Custom hooks for reusable logic (mobile detection, toast notifications)

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for the API server
- ESM (ES Modules) for modern JavaScript module system
- Environment-based configuration using dotenv

**API Design**
- RESTful endpoint at `/api/candle` for querying stock candle data
- Query parameters: symbol, date, candle number, resolution, market_open
- Time calculation logic to convert candle numbers to absolute timestamps
- Error handling with appropriate HTTP status codes and descriptive messages

**Development Features**
- Hot module reload in development via Vite
- Request/response logging middleware for debugging
- Separate build processes for client and server

### Data Storage

**Primary Database**
- MongoDB for storing stock candle data
- Collection schema includes: symbol, resolution, time, OHLCV data, symbolNumber
- Time-based queries using formatted timestamp strings (YYYY-MM-DD HH:MM:SS)
- Environment-configurable database name and collection name

**Alternative Database Support**
- Drizzle ORM configuration present for PostgreSQL support
- Schema defined with Drizzle for user management (future authentication)
- Database abstraction allows for switching between MongoDB and PostgreSQL

**In-Memory Storage**
- MemStorage class for development/testing without database dependency
- User storage implementation with UUID-based IDs

### External Dependencies

**Database Services**
- MongoDB (primary): Configured via `MONGODB_URI` environment variable
- PostgreSQL with Neon serverless: Available for future use via Drizzle ORM

**Third-Party Libraries**
- **UI Components**: Radix UI primitives for accessible, unstyled components
- **Styling**: Tailwind CSS with PostCSS for processing
- **Forms**: React Hook Form with Zod resolvers for validation
- **Date Handling**: date-fns for date manipulation and formatting
- **Icons**: Lucide React for consistent iconography
- **Development Tools**: Replit-specific plugins for error overlay, cartographer, and dev banner

**Build & Development Tools**
- TypeScript compiler for type checking
- esbuild for server bundling in production
- Vite plugins ecosystem for enhanced DX

**Key Architectural Decisions**

1. **Dual Database Support**: The application is configured with both MongoDB (actively used) and PostgreSQL (via Drizzle) to allow flexibility in data storage choices. MongoDB is currently the primary database for candle data, while PostgreSQL infrastructure is prepared for potential user management or relational data needs.

2. **Component-First UI**: Using shadcn/ui provides copy-paste components that are fully customizable and don't introduce runtime dependencies, allowing for better tree-shaking and bundle optimization.

3. **Time-Based Candle Lookup**: Rather than storing candle numbers directly, the system calculates absolute timestamps based on market open time and resolution, enabling precise queries without complex indexing.

4. **Monorepo Structure**: Client and server code share types through a `shared` directory, ensuring type safety across the stack without code duplication.

5. **Professional Financial UX**: Design prioritizes data clarity with monospace fonts for numbers, clear visual hierarchies, and Material Design influences suitable for financial applications.