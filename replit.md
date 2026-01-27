# Spectrum Management Office - Task Management System

## Overview

This is a full-stack task and employee management system built for the Spectrum Management Office (مكتب إدارة الطيف الترددي). The application provides comprehensive functionality for managing tasks, employees, calendar events, and user permissions with full Arabic RTL support.

The system features a modern React frontend with a responsive sidebar-based layout, backed by an Express.js API server with PostgreSQL database storage. Authentication is handled through Replit's OpenID Connect integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side navigation
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite for development and production builds

The frontend follows a page-based structure under `client/src/pages/` with shared components in `client/src/components/`. The application supports RTL layout for Arabic language interface.

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **Authentication**: Replit Auth via OpenID Connect (passport-based)

The server follows a modular structure:
- `server/index.ts` - Main entry point and Express setup
- `server/routes.ts` - API route definitions with permission middleware
- `server/storage.ts` - Database access layer implementing IStorage interface
- `server/db.ts` - Database connection configuration
- `server/replit_integrations/auth/` - Authentication module

### Data Storage
- **Database**: PostgreSQL (via DATABASE_URL environment variable)
- **Schema Location**: `shared/schema.ts` using Drizzle ORM table definitions
- **Migrations**: Drizzle Kit with migrations output to `./migrations`

Core tables:
- `employees` - Employee records with roles (admin/manager/employee)
- `tasks` - Task tracking with status, priority, and assignments
- `agenda_events` - Calendar events and meetings
- `permissions` - Granular permission settings per employee
- `users` - Replit Auth user records
- `sessions` - Session storage for authentication

### Authentication & Authorization
- **Authentication**: Replit OpenID Connect integration
- **Session Storage**: PostgreSQL-backed sessions with 7-day TTL
- **Permission System**: Role-based access with granular permissions (canManageTasks, canManageEmployees, canManageAgenda, canViewReports, canManagePermissions)
- Admin role bypasses all permission checks

## External Dependencies

### Third-Party Services
- **Replit Auth**: OpenID Connect authentication via Replit's identity provider
- **PostgreSQL**: Database provisioned through Replit (requires DATABASE_URL)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migration tools
- `@tanstack/react-query` - Server state management
- `express-session` / `connect-pg-simple` - Session management
- `passport` / `openid-client` - Authentication
- `zod` / `drizzle-zod` - Schema validation
- `date-fns` - Date manipulation with Arabic locale support
- Full shadcn/ui component suite via Radix UI primitives

### Environment Variables Required
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Secret for session encryption
- `ISSUER_URL` - OpenID Connect issuer (defaults to Replit)
- `REPL_ID` - Replit environment identifier