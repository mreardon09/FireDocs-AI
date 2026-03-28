# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Development server**: `npm run dev` (starts Next.js on http://localhost:3000)
- **Build**: `npm run build` (creates production build)
- **Production server**: `npm run start` (serves production build)
- **Lint**: `npm run lint` (runs ESLint)

## Architecture Overview

FireDocs AI is a Next.js 15 application that generates fire department documents using AI. The architecture follows these key patterns:

### Core Structure
- **Next.js App Router**: Uses the modern app directory structure with route-based organization
- **Supabase Integration**: Full-stack backend with PostgreSQL, authentication, and RLS policies
- **OpenAI Integration**: GPT-4 powered document generation with specialized prompts for fire service
- **TypeScript**: Fully typed codebase with strict type definitions

### Authentication & Middleware
- **Supabase Auth**: Handles user registration, login, and session management
- **Middleware**: `middleware.ts` uses Supabase middleware to protect routes and update sessions
- **RLS Policies**: Database-level security ensuring users only access their own data

### Document Generation Flow
1. User fills out document forms (4 types: IAP, Pre-Incident, AAR, Memo)
2. Form data sent to `/api/generate-document` endpoint
3. AI generates content using specialized prompts in `src/lib/ai/openai.ts`
4. Generated content saved to database with status tracking
5. User redirected to dashboard after document creation
6. Document export available in PDF and DOCX formats via `/api/export-pdf` and `/api/export-docx` endpoints

### Data Layer
- **Database Schema**: Comprehensive tables for users, documents, subscriptions, templates
- **Type Definitions**: Detailed TypeScript interfaces in `src/types/documents.ts` define all document structures
- **Supabase Clients**: Separate client/server configurations for different contexts

### Styling & UI
- **Tailwind CSS**: Custom theme with fire department branding (red/dark blue palette)
- **Custom Fonts**: Geist Sans/Mono and Outfit font families
- **Component Structure**: Reusable components in `src/components/`

## Document Types & Structure

The application supports 4 specialized document types, each with complex, structured data:

- **IAP (Incident Action Plan)**: NIMS-compliant emergency response plans
- **Pre-Incident Plans**: Building assessments and tactical information
- **After Action Reports (AAR)**: Post-incident analysis and lessons learned
- **Communication Memos**: Departmental communications

Each document type has a corresponding TypeScript interface defining its structure and required fields.

## Environment Configuration

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase connection
- `SUPABASE_SERVICE_ROLE_KEY`: Server-side Supabase operations
- `OPENAI_API_KEY`: AI document generation
- `STRIPE_*`: Payment processing (planned feature)

## Database Setup

The application requires specific Supabase tables with RLS policies. Use the SQL setup in README.md or `supabase-setup.sql` to initialize the database schema.

## Custom Branding & Export Features

### Branding System
- **Custom Headers**: Users can customize department headers via the customize page
- **Logo Support**: Upload and position logos (left, center, right) in documents
- **Color Schemes**: Primary and secondary color customization for branding
- **Font Settings**: Custom font family and size selection
- **Layout Options**: Flexible header layouts with logo positioning

### Export Capabilities
- **PDF Export**: Custom branded PDFs with proper font mapping and 1.5 line spacing
- **DOCX Export**: Microsoft Word documents with full branding support
- **Dual Format**: Export dropdown allows selection between PDF and DOCX formats
- **Branding Integration**: All exports include custom headers, logos, colors, and fonts

## Key Files to Understand

- `src/lib/ai/openai.ts`: Document generation logic and AI prompts
- `src/types/documents.ts`: Complete type definitions for all document structures
- `src/app/api/`: API routes for document generation, PDF export, and DOCX export
- `src/app/api/export-pdf/route.ts`: PDF generation with custom branding support
- `src/app/api/export-docx/route.ts`: DOCX generation with professional formatting
- `src/app/api/update-document/route.ts`: Document content and title editing endpoint
- `src/components/DocumentPreviewModal.tsx`: Document preview with export functionality
- `src/app/documents/[id]/edit/page.tsx`: Simplified content editing interface
- `middleware.ts`: Authentication and session management
- `src/lib/supabase/`: Database client configurations

## Recent Improvements

### User Experience Enhancements
- **Dashboard Redirect**: Users now redirect to dashboard after document creation instead of individual document view
- **Simplified Edit Page**: Edit page now focuses on direct content editing rather than form re-editing
- **Export Button Fixes**: Fixed TypeScript naming conflicts that prevented export functionality
- **Content-Focused Editing**: Edit page streamlined to show only title input and content textarea

### Technical Fixes
- **Next.js 15 Compatibility**: Fixed params handling with React.use() for async params
- **Export Functionality**: Resolved document.addEventListener naming conflicts
- **Branding Integration**: Custom headers now appear in both preview and exported documents
- **Content Deduplication**: Automatic removal of duplicate department headers in exports