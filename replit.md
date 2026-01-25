# ILLUS Material Studio

A professional interior design material selection and documentation platform for interior architects. Enables organizing door hardware, mirrors, and other interior materials by project and room, with room-specific finish selections.

## Overview

ILLUS Material Studio allows interior architects to:
- Create and manage projects with client and location information
- Organize materials by rooms within each project
- Select products from a curated material library
- Apply room-specific finishes and placements for each material
- Toggle between grid and list views for materials

## Tech Stack

- **Frontend**: React + TypeScript with Vite
- **Backend**: Express.js with in-memory storage + Odoo integration
- **Styling**: Tailwind CSS with custom design tokens
- **UI Components**: shadcn/ui
- **Routing**: wouter
- **State Management**: TanStack Query
- **External API**: Odoo ERP via XML-RPC (async-odoo-xmlrpc)

## Project Structure

```
client/
├── src/
│   ├── components/
│   │   ├── ui/           # shadcn/ui components
│   │   ├── app-sidebar.tsx
│   │   ├── theme-provider.tsx
│   │   └── theme-toggle.tsx
│   ├── pages/
│   │   ├── projects.tsx      # Project list page
│   │   ├── project-detail.tsx # Project with rooms
│   │   ├── room-detail.tsx    # Room with materials
│   │   ├── library.tsx        # Material library
│   │   └── not-found.tsx
│   ├── App.tsx
│   └── index.css          # Design tokens and utilities
server/
├── routes.ts              # API endpoints
├── storage.ts             # In-memory storage with sample products
├── odoo.ts                # Odoo XML-RPC client
└── index.ts
shared/
└── schema.ts              # Data models and types
```

## Odoo Integration

The application connects to an Odoo ERP instance for data synchronization.

### Configuration (Environment Variables)
- `ODOO_URL` - Odoo server URL (e.g., https://www.illus-object.com/)
- `ODOO_DATABASE` - Odoo database name (e.g., illus)
- `ODOO_USERNAME` - Odoo user email
- `ODOO_API_KEY` - Odoo API key (stored as secret)

### Odoo API Endpoints
- `GET /api/odoo/status` - Get Odoo connection status and configuration
- `POST /api/odoo/connect` - Establish connection to Odoo
- `GET /api/odoo/test` - Test connection with sample data retrieval

### Odoo Client Methods (server/odoo.ts)
- `connect()` - Authenticate with Odoo server
- `search(model, domain, options)` - Search for record IDs
- `searchRead(model, domain, fields, options)` - Search and read records
- `read(model, ids, fields)` - Read specific records by ID
- `create(model, values)` - Create a new record
- `write(model, ids, values)` - Update existing records
- `unlink(model, ids)` - Delete records
- `searchCount(model, domain)` - Count matching records
- `fieldsGet(model, attributes)` - Get field definitions

## Data Models

- **Project**: name, client, location, status (concept/in_design/approved/executed), notes
- **Room**: name, type (private/wet_room/circulation/living/office/other), description, notes
- **Product**: name, collection, category, availableFinishes, availableTreatments, dimensions, mounting, maintenance
- **RoomMaterial**: productId, finish, treatment, position, quantity, notes

## API Endpoints

### Projects
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get project by ID
- `POST /api/projects` - Create project
- `PATCH /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Rooms
- `GET /api/projects/:projectId/rooms` - Get rooms by project
- `GET /api/rooms/:id` - Get room by ID
- `POST /api/projects/:projectId/rooms` - Create room
- `PATCH /api/rooms/:id` - Update room
- `DELETE /api/rooms/:id` - Delete room

### Products
- `GET /api/products` - List all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product
- `PATCH /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Room Materials
- `GET /api/rooms/:roomId/materials` - Get materials by room
- `POST /api/rooms/:roomId/materials` - Add material to room
- `PATCH /api/room-materials/:id` - Update room material
- `DELETE /api/room-materials/:id` - Remove material from room

## Design System

The application uses a warm, neutral color palette with:
- Light mode: Warm whites and soft browns for a high-end, serene aesthetic
- Dark mode: Rich browns and warm grays
- Typography: Plus Jakarta Sans for UI, Libre Baskerville for headings
- Spacing: Consistent padding and margins using Tailwind's spacing scale

## Running the Application

The application runs on port 5000 with the workflow command:
```
npm run dev
```

## Pre-seeded Products

The material library includes sample products:
- Arc Door Handle (Minimal Series)
- Linear Pull Handle (Minimal Series)
- Concealed Hinge System (Invisible Hardware)
- Floating Shelf Mirror (Reflection)
- Circular Vanity Mirror (Reflection)
- Towel Ring (Bath Essentials)
- Robe Hook (Bath Essentials)
- Flush Pull (Invisible Hardware)

Each product has available finishes (bronze, stainless steel, black steel, brass, chrome, nickel, copper) and surface treatments (matte, polished, brushed, satin, antique).
