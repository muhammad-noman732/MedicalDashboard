# Doctor Management System

## Overview

MediConnect is a comprehensive healthcare management platform that facilitates interactions between patients, doctors, and administrators. The system provides role-based access control with distinct functionality for each user type. Patients can find and book appointments, doctors can manage their schedules and patient interactions, and administrators can oversee the entire platform including doctor approvals and system analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built using **React** with a modern tech stack optimized for healthcare workflows:

- **React with TypeScript** - Provides type safety and better developer experience for healthcare data handling
- **Redux Toolkit** - Manages complex application state across multiple user roles and appointment flows
- **React Query (@tanstack/react-query)** - Handles API calls, caching, and data synchronization for real-time appointment updates
- **Wouter** - Lightweight routing solution for role-based navigation
- **TailwindCSS + Shadcn UI** - Provides consistent, accessible UI components suitable for healthcare interfaces

The architecture supports role-based rendering with distinct interfaces for patients (appointment booking), doctors (schedule management), and administrators (system oversight).

### Backend Architecture

The backend follows a **Node.js/Express** pattern with PostgreSQL database integration:

- **Express.js** - RESTful API server handling authentication, appointments, and user management
- **Drizzle ORM** - Type-safe database operations with PostgreSQL
- **Role-based API endpoints** - Separate routes for user management, doctor operations, patient services, and admin functions
- **Middleware architecture** - Request logging, error handling, and authentication validation

The API structure separates concerns by entity type (users, doctors, patients, appointments) while maintaining data consistency across role boundaries.

### Database Design

**PostgreSQL** with Drizzle ORM provides the data persistence layer:

- **User management** - Unified user table with role-based differentiation (admin/doctor/patient)
- **Healthcare entities** - Separate tables for patients, doctors, specialties, and appointments
- **Appointment system** - Complex scheduling with status tracking, availability management, and review capabilities
- **Referential integrity** - Foreign key relationships ensure data consistency across user interactions

The schema supports medical workflow requirements including appointment scheduling, doctor availability, and patient history tracking.

### Authentication System

**Firebase Authentication** handles user identity and security:

- **Multi-provider support** - Email/password and Google OAuth integration
- **Role-based access control** - User roles determine available features and data access
- **Session management** - Firebase handles token validation and user session persistence
- **Integration pattern** - Firebase UID links to internal user records for role-specific data

This approach separates authentication concerns from business logic while maintaining secure access patterns.

### State Management

**Redux Toolkit** manages complex application state:

- **Feature-based slices** - Separate state management for auth, doctors, appointments, and patients
- **Async operations** - Redux Toolkit Query integration for API state synchronization
- **Role-specific data** - State structure adapts to user roles and permissions
- **Real-time updates** - State updates reflect appointment changes and doctor availability

The state architecture supports the multi-role nature of healthcare workflows with appropriate data isolation.

### Development Architecture

**Vite-based development** with modern tooling:

- **Hot module replacement** - Fast development iteration for UI components
- **TypeScript configuration** - Shared types between frontend and backend
- **Path aliasing** - Clean import structure for components and utilities
- **Build optimization** - Separate client and server build processes

## External Dependencies

### Core Infrastructure
- **Neon Database** - PostgreSQL hosting with connection pooling via `@neondatabase/serverless`
- **Firebase** - Authentication service with Google OAuth support
- **Vite** - Build tool and development server

### UI and Styling
- **Radix UI** - Accessible component primitives for healthcare interfaces
- **TailwindCSS** - Utility-first styling framework
- **Lucide React** - Medical and healthcare appropriate icons

### Data Management
- **React Query** - Server state management and caching for appointment data
- **Redux Toolkit** - Client state management for user sessions and role-based data
- **Drizzle ORM** - Type-safe database operations with PostgreSQL

### Development Tools
- **TypeScript** - Type safety across healthcare data models
- **ESBuild** - Fast bundling for production deployments
- **React Hook Form** - Form management for patient and doctor data entry

### Healthcare-Specific Considerations
- **Date-fns** - Date manipulation for appointment scheduling
- **Zod validation** - Schema validation for medical data integrity
- **Session management** - Secure user session handling for patient privacy

The dependency choices prioritize data security, type safety, and accessibility requirements typical of healthcare applications.