# Business Suite React stores

Ports the two original Smart ERP Zustand stores into the Business Suite React
feature without adding a new state-management dependency.

- `chat-store.ts`: conversation/message state, active conversation, widget
  visibility, loading flags, message ordering, unread counts and conversation
  removal.
- `file-clipboard-store.ts`: file copy/cut clipboard state and clearing.
- `store-core.ts`: small external-store adapter built on React
  `useSyncExternalStore`, with selector hooks and imperative
  `getState` / `setState` / `subscribe` access.

These are client-side ephemeral UI stores only. They do not persist messages or
files, perform Supabase queries, or replace tenant authorization. Chat and file
operations must continue through their tenant-scoped services and RLS policies.

Import from this folder's `index.ts`. No Zustand dependency is required.
