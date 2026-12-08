# Transport

The transport module manages a school's fleet, routes, stops, crew assignments, learner allocations, trip manifests and vehicle safety inspections.

## Module structure

- `SchoolTransport.tsx`: dashboard workspace and operational screens
- `services/transport.service.ts`: tenant-scoped Supabase reads and domain operations
- `index.ts`: public module exports

## Capabilities

- Register vehicles, seat capacity, insurance expiry and inspection expiry.
- Create pickup/drop-off routes and ordered stops with scheduled times and landmarks.
- Assign appointed drivers and transport attendants to a vehicle and route.
- Allocate existing school learners to routes and stops, record guardian contact and monthly transport fee.
- Start and complete morning pickup, evening drop-off and special trips.
- Record a per-trip learner manifest (picked up, dropped off, absent or not expected).
- Record vehicle safety checks, defects, inspection outcomes and follow-up dates.

## Staff roles

- `transport_manager`: manages vehicles, routes, stops, crew assignments and learner allocations; can operate trips and record inspections.
- `driver`: operates transport trips and records vehicle inspections.
- `transport_attendant`: assists with trip operation and learner manifests.

School Director, Headteacher and platform administrators retain oversight. Staff must be appointed through the existing school role appointment workflow.

## Data and security

- Uses the existing central Supabase project and `school_members` membership system.
- Learners are read from the existing `students` and `persons` records; no duplicate learner registry is created.
- All transport records are school-scoped with composite tenant foreign keys and Row Level Security.
- Database access grants are explicit for authenticated users; RLS determines which school records each role can access.
- No separate Worker, database, hardcoded demo school or public anonymous access is introduced.

## Future extensions

Guardian SMS notifications, GPS/live vehicle tracking, route map visualization, transport fee assessment integration and fuel/maintenance cost accounting can be added without changing the tenant model.
