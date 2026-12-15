/**
 * Runtime-neutral server notification facade.
 *
 * The original implementation hosted a Node.js "ws" server and depended on
 * Node HTTP/net sockets plus NextAuth JWTs. Those assumptions do not apply to
 * the Vite + Cloudflare Workers + Supabase platform. Realtime transport and
 * authentication are provided by Supabase Realtime and Supabase Auth instead.
 */
import type { EntityType, ActionType } from './events';
import { broadcastChange } from './broadcast';

/** Publish a tenant-scoped event through the configured Supabase Realtime client. */
export function notifyDataChange(
  tenantId: string,
  entityType: EntityType,
  action: ActionType,
  id: string,
  data?: Record<string, unknown>
): void {
  broadcastChange(tenantId, entityType, action, id, data);
}

/**
 * Node WebSocket server lifecycle is intentionally not emulated in a Worker.
 * Configure the Supabase client with configureRealtimeBroadcast() and use
 * WebSocketClient in the browser instead.
 */
export const realtimeTransport = 'supabase-realtime' as const;
