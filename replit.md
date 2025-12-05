# Vera - Dating Platform

## Overview

Vera is an exclusive dating platform that prioritizes safety, verification, and genuine connections. The application is built as a full-stack web application with a focus on member screening, safety ratings, and secure connections between verified users. The platform features user profiles with comprehensive verification badges, a matching/connection system, real-time messaging, safety reviews, and premium membership tiers.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React with TypeScript for the UI layer
- Vite as the build tool and development server
- Wouter for client-side routing
- TanStack Query (React Query) for server state management and API calls
- Framer Motion for animations and transitions

**UI Framework:**
- Shadcn/ui component library built on Radix UI primitives
- Tailwind CSS for styling with a custom design system
- Custom theme using CSS variables for colors (primary, gold accent, etc.)
- Typography system combining DM Sans and Playfair Display fonts

**Design Pattern:**
The frontend follows a component-based architecture with clear separation of concerns:
- Pages define route-level components (`/client/src/pages/`)
- Reusable UI components in `/client/src/components/ui/`
- Feature-specific components organized by domain (layout, profile, reviews, membership)
- Custom hooks for shared logic (`/client/src/hooks/`)
- Centralized API layer using TanStack Query hooks (`/client/src/lib/api.ts`)

**State Management:**
- Server state managed through TanStack Query with query invalidation
- Local UI state handled with React hooks
- No global state management library - relies on React Query's caching

### Backend Architecture

**Technology Stack:**
- Node.js with Express.js for the HTTP server
- TypeScript for type safety across the entire stack
- PostgreSQL as the primary database
- Drizzle ORM for database operations and schema management

**API Design:**
RESTful API with conventional HTTP methods:
- GET for retrieving resources (users, connections, messages, reviews)
- POST for creating resources
- Query parameters for filtering (age range, location, interests, connection status)

**Error Handling:**
- Zod schema validation on API requests
- Structured error responses with appropriate HTTP status codes
- Validation errors converted to friendly messages using zod-validation-error

**Data Access Layer:**
The storage layer implements an interface-based design (`IStorage`) with a Drizzle implementation:
- Abstraction allows for potential storage backend swapping
- Methods organized by domain (users, connections, messages, reviews)
- Complex queries handled with Drizzle's query builder
- Proper use of SQL transactions where needed (implied by the ORM usage)

### Database Schema

**Core Tables:**
1. **users** - Central user profiles with identity and safety information
   - Includes verification status, safety ratings, badges, premium status
   - Interests and location stored for matching/filtering

2. **connections** - Manages relationships between users
   - Status-based workflow: pending → accepted/rejected
   - Bidirectional relationship tracking (requester/receiver)

3. **messages** - Direct messaging between connected users
   - Supports read/unread status tracking
   - Links to both sender and recipient

4. **reviews** - Safety and behavior ratings
   - Users can review each other post-interaction
   - Includes safety ratings and profile accuracy assessments
   - Powers the reputation/safety rating system

**Schema Management:**
- Drizzle Kit for migrations (`/migrations` directory)
- Schema defined in shared TypeScript (`/shared/schema.ts`)
- Zod schemas generated from Drizzle tables for validation

### Code Sharing Strategy

**Shared Module:**
The `/shared` directory contains code used by both frontend and backend:
- Database schema definitions
- TypeScript types inferred from schema
- Zod validation schemas for API contracts

This ensures type safety across the client-server boundary and eliminates duplicate type definitions.

### Development vs Production

**Development Mode:**
- Vite dev server runs on port 5000
- Hot module replacement enabled
- Source maps for debugging
- Replit-specific plugins for cartographer and dev banner

**Production Build:**
- Client built with Vite to `/dist/public`
- Server bundled with esbuild to `/dist/index.cjs`
- Static file serving from Express
- Selective dependency bundling (allowlist approach to reduce cold start time)

### Authentication & Security

**Current Implementation:**
- Hardcoded demo user for development (`CURRENT_USER_ID`)
- No authentication system implemented yet
- Placeholder for future session/auth integration

**Planned Security Features:**
Based on the UI and schema, the platform is designed for:
- Identity verification workflows
- Background check integration
- Safety rating system
- Profile verification badges

## External Dependencies

### Third-Party UI Libraries
- **Radix UI** - Headless component primitives for accessibility
- **Lucide React** - Icon library
- **Embla Carousel** - Carousel/slider functionality
- **CMDK** - Command menu component
- **Framer Motion** - Animation library
- **date-fns** - Date formatting and manipulation

### Backend Services & Tools
- **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`) - Database ORM and migration tool
- **PostgreSQL** (`pg`) - Relational database via `node-postgres` driver
- **Zod** - Runtime schema validation
- **Express.js** - Web server framework
- **connect-pg-simple** - PostgreSQL session store (prepared for future auth)

### Build & Development Tools
- **Vite** - Frontend build tool and dev server
- **esbuild** - Backend bundling
- **TypeScript** - Type system across the stack
- **Tailwind CSS** - Utility-first CSS framework
- **PostCSS** - CSS processing with autoprefixer

### Database Configuration
- Connection via `DATABASE_URL` environment variable
- Schema location: `./shared/schema.ts`
- Migrations output: `./migrations`
- Dialect: PostgreSQL

### Replit-Specific Integrations
- `@replit/vite-plugin-runtime-error-modal` - Development error overlay
- `@replit/vite-plugin-cartographer` - Replit development features
- `@replit/vite-plugin-dev-banner` - Development environment banner
- Custom meta images plugin for OpenGraph images on Replit deployments