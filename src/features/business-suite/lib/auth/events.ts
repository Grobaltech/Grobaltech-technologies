export type AuthScope = 'account' | 'company'
export type AuthEventType = 'login' | 'logout'
export interface AuthEvent { type: AuthEventType; scope: AuthScope; timestamp: number }
const eventKey = (scope: AuthScope) => `auth_sync_event_${scope}`
const sessionKey = (scope: AuthScope) => `auth_logged_in_${scope}`
export function broadcastAuthEvent(type: AuthEventType, scope: AuthScope): void {
 if(typeof window==='undefined') return
 const event:AuthEvent={type,scope,timestamp:Date.now()}
 try { localStorage.setItem(eventKey(scope),JSON.stringify(event)); if(type==='login') localStorage.setItem(sessionKey(scope),'true'); else localStorage.removeItem(sessionKey(scope)) } catch { /* storage unavailable */ }
}
export function parseAuthEvent(event:StorageEvent,scope:AuthScope):AuthEvent|null {
 if(event.key!==eventKey(scope)||!event.newValue) return null
 try { const value=JSON.parse(event.newValue) as AuthEvent; return value.scope===scope&&['login','logout'].includes(value.type)&&typeof value.timestamp==='number'?value:null } catch { return null }
}
export function hasSessionFlag(scope:AuthScope):boolean { if(typeof window==='undefined') return false; try{return localStorage.getItem(sessionKey(scope))==='true'}catch{return false} }
export function clearSessionFlag(scope:AuthScope):void { if(typeof window!=='undefined') try{localStorage.removeItem(sessionKey(scope))}catch{/* ignored */} }
