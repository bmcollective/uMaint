# HomeKeeper - Home Maintenance Manager

## Overview

HomeKeeper is a mobile-first web application designed to help homeowners manage and maintain all aspects of their home. The application provides property management, equipment tracking, maintenance scheduling, and task management capabilities through an intuitive mobile interface.

### Recent Updates (November 2025)

**New Features:**
1. **Bulk Maintenance Schedule Generation**: After creating a property with AI-suggested equipment, users are now prompted to automatically generate maintenance schedules for all equipment items at once. Uses parallel API calls for optimal performance (5-15 seconds for multiple equipment items vs 20-40 seconds sequential). Users can review all generated tasks, select/deselect individual tasks, and batch-create selected tasks with a single click.

**Bug Fixes:**
1. **Decimal Hours Support**: Fixed schema validation error where AI-generated maintenance tasks with fractional hours (e.g., 1.5, 2.5 hours) were failing to save. Changed `estimated_duration_hours` column from INTEGER to REAL to accept decimal values.
2. **Cache Invalidation**: Fixed issue where batch-created tasks weren't appearing in task lists immediately after creation. Updated React Query cache invalidation to use prefix matching (`exact: false`) to refresh all property-scoped queries including nested task lists.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The application follows a full-stack TypeScript architecture with a clear separation between client and server components:

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: React Query (TanStack Query) for server state
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon serverless PostgreSQL
- **Authentication**: Replit Auth (OpenID Connect)
- **Session Management**: Express sessions with PostgreSQL storage
- **AI Integration**: OpenAI via Replit AI Integrations for equipment suggestions

### Mobile-First Design
- Progressive Web App (PWA) capabilities with manifest.json
- Responsive design optimized for mobile devices
- Bottom navigation pattern for mobile UX
- Touch-friendly interface elements

## Key Components

### Authentication System
- **Provider**: Replit Auth integration with OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **User Management**: Automatic user provisioning and profile management
- **Security**: HTTP-only cookies with secure session handling

### Database Schema
- **Users**: Profile information and authentication details
- **Properties**: Home/property management with ownership tracking
  - Individual address fields: street, unit (optional), city, state (2-letter uppercase), zipCode
  - Full formatted address constructed automatically from individual fields
- **Equipment**: Categorized home equipment and systems
- **Equipment Categories**: Predefined categories (HVAC, Plumbing, Electrical, etc.)
- **Maintenance Tasks**: Scheduled and ad-hoc maintenance tasks
  - Cost estimate fields: estimatedCostDIY, estimatedCostContractor, estimatedDurationHours
  - Enables accurate spend forecasting from AI-generated task estimates
- **Task History**: Completion tracking and activity logs
  - Actual costs tracked: totalCost, hoursSpent, minutesSpent, completedByType (DIY/contractor)
- **Property Shares**: Multi-user property access (future feature)

**Cascade Deletion Behavior:**
The database schema implements CASCADE constraints on foreign keys to ensure data integrity:
- Deleting a **property** automatically removes: equipment, maintenance tasks, task history, and property shares
- Deleting **equipment** automatically removes: associated maintenance tasks and their history
- Deleting a **maintenance task** automatically removes: task history records

This ensures the UI warning dialogs accurately reflect what will be deleted, with the database handling all cascading deletions automatically.

### Core Features
1. **Property Management**: Add/edit properties, set active property, view property details, delete with cascade
   - Properties page displays clickable equipment category shortcuts
   - Category buttons navigate to equipment page with category pre-filtered
2. **AI-Powered Equipment Suggestions**: When adding a new property, AI analyzes the address and suggests 3-10 relevant equipment items per category (enhanced from previous 2-5 limit). Users can select suggested items to quickly populate their equipment list.
   - HVAC Systems: 3-6 items
   - Plumbing: 4-8 items
   - Electrical: 3-6 items
   - Appliances: 5-10 items
   - Exterior: 4-8 items
   - Safety Systems: 4-7 items
   - Flooring: 2-5 items
   - Windows & Doors: 3-6 items
3. **AI-Powered Maintenance Schedule Generation**: After adding equipment (either during property setup or manually), AI generates a comprehensive maintenance schedule with 3-8 detailed tasks per equipment item
   - Each generated task includes:
     - Title and description explaining why maintenance is important
     - Step-by-step instructions for completing the task
     - Recommended frequency (in days) based on industry best practices
     - Priority level (low/medium/high) for safety and longevity
     - Estimated duration in hours
     - Cost estimates for both DIY and contractor completion
   - Users can review all generated tasks in an interactive dialog
   - Tasks are pre-selected by default but can be individually toggled
   - Selected tasks are batch-created with a 7-day initial due date
   - Automatic equipment association for tracking
4. **Equipment Tracking**: Categorized equipment with maintenance schedules, delete with cascade
   - Filter by category via URL parameters for direct access
5. **Task Management**: Create, complete, and track maintenance tasks
6. **Calendar View**: Monthly calendar with task visualization
7. **Dashboard**: Status overview with upcoming tasks and recent activity
8. **Spend Tracking and Insights**: Comprehensive spending analytics with actual and forecasted costs
   - **Actual Spend**: Tracks real costs from completed tasks via task history
   - **Forecasted Spend**: Predicts future spending using AI-generated cost estimates from scheduled tasks
   - **Intelligent Forecasting**: Prioritizes DIY estimates, falls back to contractor costs, then historical averages
   - **Spend Overview**: Clear breakdown of actual vs forecasted spend (90-day window)
   - **Time Tracking**: Total hours invested and average per task
   - **Detailed Analytics**: Monthly trends, equipment category costs, DIY vs contractor split
   - **Future Projections**: 30-day, 90-day, and annual spending forecasts

**Deletion Features:**
- All deletion operations include comprehensive warning dialogs
- Dialogs explicitly list all data that will be permanently removed
- Database cascade deletion ensures complete data cleanup
- Users must confirm destructive actions with prominent "cannot be undone" warnings

### UI Components
- **Layout**: App header with property selector, bottom navigation
- **Dashboard**: Status cards, quick actions, upcoming tasks, recent activity
- **Tasks**: Task cards with completion tracking and filtering
- **Calendar**: Monthly grid view with task indicators
- **Forms**: Property and equipment creation with validation

## Data Flow

### Authentication Flow
1. User accesses protected route
2. Middleware checks session validity
3. Redirects to Replit Auth if not authenticated
4. Returns user profile data on successful authentication

### Task Management Flow
1. Equipment added to property generates default maintenance tasks
2. Tasks displayed in dashboard, task list, and calendar views
3. Users can complete tasks, which updates task history
4. Dashboard statistics update in real-time via React Query

### Property Management Flow
1. Users create properties using individual address fields (name, street, unit, city, state, ZIP code)
2. Backend constructs full formatted address from individual components
3. AI analyzes the property address and suggests relevant equipment
4. Users select which suggested equipment items to track
5. Property and selected equipment are created together
6. Property set as active for current session
7. All equipment and tasks scoped to active property
8. Property switching updates all related data views

**Address Input Standards:**
- Individual fields following real estate industry standards
- Street address (required)
- Unit/Apt # (optional)
- City (required)
- State (required, 2-letter code, auto-converted to uppercase)
- ZIP code (required, supports 5-digit or 5+4 format)
- Backend enforces uppercase state codes for data consistency
- Full address formatted as: "street, unit, city, state zipCode"

### AI Equipment Suggestion Flow
1. User enters property address in creation dialog
2. Frontend calls `/api/properties/suggest-equipment` endpoint
3. Backend uses OpenAI (via Replit AI Integrations) to generate contextual suggestions
4. AI categorizes equipment by type (HVAC, Plumbing, Electrical, etc.)
5. If AI fails, system falls back to curated default suggestions
6. User selects desired equipment items via checkboxes
7. Selected items are batch-created with the property
8. Equipment categories must match seeded database categories for proper linking

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe database ORM with PostgreSQL dialect
- **@tanstack/react-query**: Server state management and caching
- **express**: Web server framework
- **passport**: Authentication middleware
- **openai**: OpenAI API client for AI-powered equipment suggestions

### UI Dependencies
- **@radix-ui/react-***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **date-fns**: Date manipulation utilities

### Development Dependencies
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **tsx**: TypeScript execution for development

## Deployment Strategy

### Build Process
1. **Frontend**: Vite builds React application to `dist/public`
2. **Backend**: esbuild bundles server code to `dist/index.js`
3. **Database**: Drizzle migrations applied via `db:push` command

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string (required)
- **SESSION_SECRET**: Session encryption key (required)
- **REPL_ID**: Replit environment identifier (for auth)
- **NODE_ENV**: Environment mode (development/production)

### Production Setup
- Single Node.js process serving both API and static files
- PostgreSQL database with connection pooling
- Express sessions with database persistence
- PWA capabilities for mobile installation

### Development Workflow
- `npm run dev`: Starts development server with hot reload
- `npm run build`: Creates production build
- `npm run start`: Runs production server
- `npm run db:push`: Applies database schema changes

The application is designed to be deployed on Replit with automatic database provisioning and authentication integration. The mobile-first PWA approach ensures optimal performance on mobile devices while maintaining full functionality on desktop browsers.