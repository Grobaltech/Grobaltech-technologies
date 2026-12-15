/** Browser throttle for UX only. Production brute-force protection must run at a trusted auth/API edge. */
export interface RateLimitConfig{maxAttempts:number;windowMs:number;category:string}
export interface RateLimitResult{limited:boolean;remaining:number;retryAfterMs?:number}
interface State{attempts:number;first:number;lockedUntil?:number}
const store=new Map<string,State>()
export function checkRateLimit(key:string,c:RateLimitConfig):RateLimitResult{
 const s=store.get(c.category+':'+key.toLowerCase());if(!s||Date.now()-s.first>c.windowMs)return{limited:false,remaining:c.maxAttempts}
 if(s.lockedUntil&&s.lockedUntil>Date.now())return{limited:true,remaining:0,retryAfterMs:s.lockedUntil-Date.now()}
 return s.attempts>=c.maxAttempts?{limited:true,remaining:0,retryAfterMs:Math.max(0,s.first+c.windowMs-Date.now())}:{limited:false,remaining:c.maxAttempts-s.attempts}
}
export function recordRateLimitAttempt(key:string,c:RateLimitConfig):void{const id=c.category+':'+key.toLowerCase(),now=Date.now(),s=store.get(id),fresh=!s||now-s.first>c.windowMs,n=fresh?1:s.attempts+1;store.set(id,{attempts:n,first:fresh?now:s.first,lockedUntil:n>=c.maxAttempts?now+c.windowMs:undefined})}
export function clearRateLimit(key:string,category:string){store.delete(category+':'+key.toLowerCase())}
export function cleanupRateLimits(){for(const[k,s]of store)if(s.first<Date.now()-86400000)store.delete(k)}
export const LOGIN_RATE_LIMIT={maxAttempts:5,windowMs:15*60*1000,category:'login'}
export const RESET_PASSWORD_RATE_LIMIT={maxAttempts:5,windowMs:60*60*1000,category:'reset_password'}
export const REGISTER_RATE_LIMIT={maxAttempts:5,windowMs:60*60*1000,category:'register'}
