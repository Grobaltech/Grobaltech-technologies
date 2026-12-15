# Business Suite realtime

Port of the original Smart ERP `src/lib/websocket/` folder (six files) to
Grobaltech's React/Vite, Cloudflare Workers and central Supabase architecture.

## Files

- `events.ts`: entity/event contracts and legacy table-to-entity mapping.
- `channels.ts`: tenant, account, work-order, estimate and staff-chat topics,
  channel parsing, authorization helper and default tenant topics.
- `client.ts`: browser subscription client with event, data-change, presence
  and connection-status handlers.
- `broadcast.ts`: tenant/account broadcast publishing and activity-log bridge.
- `server.ts`: runtime-neutral notification facade.
- `index.ts`: public exports.

## Transport and authentication adaptation

The original `server.ts` starts a Node `ws` server using `http`, `net`,
`jsonwebtoken`, custom server upgrade handling and NextAuth JWT secrets.
That server cannot run inside the project's Cloudflare Worker/static-assets
runtime and must not be carried over as a Node server. This port uses Supabase
Realtime channels and Supabase Auth instead; no separate WebSocket server,
NextAuth secret, raw JWT token in URLs, or D1 database is introduced.

Before publishing, call `configureRealtimeBroadcast(supabase)` with the
authenticated Grobaltech Supabase client. Construct `WebSocketClient` with
that client, the authenticated user ID, and the currently authorized Business
Suite tenant ID. Supabase Auth owns token refresh.

## Security requirements before production

- Enable and configure private-channel authorization policies in Supabase
  Realtime. The client-side `canSubscribe` helper is not a security boundary.
- Derive tenant and user IDs from trusted membership/session state; never
  accept a client-supplied tenant ID as proof of access.
- Resource channels (work orders, estimates and staff chat) require server-side
  ownership and membership checks before use. The legacy synchronous helper
  remains a convenience only.
- Publish minimal event payloads (prefer IDs and action metadata). Do not
  broadcast payment details, personal data, credentials, or full records.
- For privileged server-side broadcasts, use a trusted Edge Function with
  service-role credentials held only in server secrets. Never expose service
  role credentials in React.
- Add Supabase Realtime policies for the private topic naming scheme before
  enabling these subscriptions in production.

The Node WebSocket server's connection counters, IP limits, custom JWT
verification, SSE endpoint, and process-local client registry are not retained:
Supabase Realtime manages transport connections and the central Supabase Auth
and RLS model governs access. This folder does not create database migrations
or configure Realtime policies. Those require alignment with the final tenant
membership tables and RLS policies.

No build or tests were run.
