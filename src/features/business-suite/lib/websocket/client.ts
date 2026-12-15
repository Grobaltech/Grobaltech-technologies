import type { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import type { EntityType, DataChangeEvent, PresenceEvent } from './events';
import { getTenantChannel, getAccountChannel } from './channels';
export type ConnectionStatus='connecting'|'connected'|'disconnected'|'reconnecting';
export type TransportType='websocket'|'sse'|'polling';
export type MessageHandler=(message:DataChangeEvent|PresenceEvent)=>void;
export type DataChangeHandler=(event:DataChangeEvent)=>void;
export type PresenceHandler=(event:PresenceEvent)=>void;
export type StatusChangeHandler=(status:ConnectionStatus)=>void;
export interface WebSocketClientOptions { supabase: SupabaseClient; tenantId?:string; userId:string; }
export class WebSocketClient {
 private channels=new Map<string,RealtimeChannel>();
 private messageHandlers=new Set<MessageHandler>();
 private dataHandlers=new Map<EntityType|'*',Set<DataChangeHandler>>();
 private presenceHandlers=new Map<string,Set<PresenceHandler>>();
 private statusHandlers=new Set<StatusChangeHandler>();
 private status:ConnectionStatus='disconnected';
 private readonly options:WebSocketClientOptions;
 constructor(options:WebSocketClientOptions){this.options=options;}
 connect():void {
  if(this.status==='connected'||this.status==='connecting')return;
  this.setStatus('connecting');
  const topics=[getAccountChannel(this.options.userId),...(this.options.tenantId?[getTenantChannel(this.options.tenantId,'item').replace(/:items$/,'')+':*']:[])];
  topics.forEach(topic=>this.openChannel(topic));
 }
 private openChannel(topic:string):void {
  if(this.channels.has(topic))return;
  const channel=this.options.supabase.channel(topic,{config:{private:true}});
  channel.on('broadcast',{event:'data-change'},({payload})=>this.dispatch(payload as DataChangeEvent));
  channel.on('broadcast',{event:'presence-change'},({payload})=>this.dispatchPresence(payload as PresenceEvent));
  channel.subscribe(state=>{if(state==='SUBSCRIBED')this.setStatus('connected');else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT')this.setStatus('reconnecting');else if(state==='CLOSED'&&this.channels.size===0)this.setStatus('disconnected');});
  this.channels.set(topic,channel);
 }
 disconnect():void {const all=[...this.channels.values()];this.channels.clear();void Promise.all(all.map(c=>this.options.supabase.removeChannel(c)));this.setStatus('disconnected');}
 subscribe(channels:string[]):void {channels.forEach(c=>this.openChannel(c));}
 unsubscribe(channels:string[]):void {channels.forEach(c=>{const channel=this.channels.get(c);if(channel){this.channels.delete(c);void this.options.supabase.removeChannel(channel);}});}
 onMessage(fn:MessageHandler):()=>void{this.messageHandlers.add(fn);return()=>this.messageHandlers.delete(fn);}
 onDataChange(type:EntityType|'*',fn:DataChangeHandler):()=>void{if(!this.dataHandlers.has(type))this.dataHandlers.set(type,new Set());this.dataHandlers.get(type)!.add(fn);return()=>this.dataHandlers.get(type)?.delete(fn);}
 onPresence(resource:string,fn:PresenceHandler):()=>void{if(!this.presenceHandlers.has(resource))this.presenceHandlers.set(resource,new Set());this.presenceHandlers.get(resource)!.add(fn);return()=>this.presenceHandlers.get(resource)?.delete(fn);}
 onStatusChange(fn:StatusChangeHandler):()=>void{this.statusHandlers.add(fn);return()=>this.statusHandlers.delete(fn);}
 getStatus():ConnectionStatus{return this.status;}
 getTransport():TransportType{return 'websocket';}
 isConnected():boolean{return this.status==='connected';}
 updateToken(_token:string):void { /* Supabase Auth owns token refresh; reconnect after auth changes if needed. */ }
 private setStatus(s:ConnectionStatus){this.status=s;this.statusHandlers.forEach(fn=>fn(s));}
 private dispatch(event:DataChangeEvent){this.messageHandlers.forEach(fn=>fn(event));this.dataHandlers.get(event.type)?.forEach(fn=>fn(event));this.dataHandlers.get('*')?.forEach(fn=>fn(event));}
 private dispatchPresence(event:PresenceEvent){this.messageHandlers.forEach(fn=>fn(event));this.presenceHandlers.get(event.resource)?.forEach(fn=>fn(event));}
}
