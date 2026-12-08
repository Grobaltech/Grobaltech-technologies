import { supabase } from '../../../../lib/supabase'

export type CommunicationAudience='all'|'staff'|'guardians'|'class'
export type CommunicationPriority='low'|'normal'|'high'|'urgent'
export type CommunicationStatus='draft'|'published'|'archived'
export type CommunicationClass={id:string;name:string}
export type SchoolAnnouncement={id:string;school_id:string;title:string;body:string;audience_type:CommunicationAudience;class_id:string|null;priority:CommunicationPriority;status:CommunicationStatus;publish_at:string|null;expires_at:string|null;created_by:string|null;created_at:string;updated_at:string;class_name?:string}
export type AnnouncementDraft={title:string;body:string;audience_type:CommunicationAudience;class_id:string;priority:CommunicationPriority;expires_at:string}

export async function loadSchoolCommunications(schoolId:string){
 const {data:userResult}=await supabase.auth.getUser()
 const userId=userResult.user?.id
 if(!userId)throw new Error('Your session has expired. Please sign in again.')
 const [announcementsResult,classesResult,readsResult]=await Promise.all([
  supabase.from('school_communication_announcements').select('id,school_id,title,body,audience_type,class_id,priority,status,publish_at,expires_at,created_by,created_at,updated_at').eq('school_id',schoolId).order('created_at',{ascending:false}).limit(300),
  supabase.from('classes').select('id,name').eq('school_id',schoolId).order('name'),
  supabase.from('school_communication_announcement_reads').select('announcement_id').eq('school_id',schoolId).eq('user_id',userId)
 ])
 if(announcementsResult.error)throw announcementsResult.error
 if(classesResult.error)throw classesResult.error
 if(readsResult.error)throw readsResult.error
 const classes=(classesResult.data||[]) as CommunicationClass[]
 const classMap=new Map(classes.map(x=>[x.id,x.name]))
 const announcements=(announcementsResult.data||[]).map(x=>({...x,class_name:x.class_id?classMap.get(x.class_id)||'Class':undefined})) as SchoolAnnouncement[]
 return {announcements,classes,readIds:new Set((readsResult.data||[]).map(x=>x.announcement_id as string))}
}
export async function createSchoolAnnouncement(schoolId:string,draft:AnnouncementDraft){
 const {data:userResult}=await supabase.auth.getUser()
 const userId=userResult.user?.id
 if(!userId)throw new Error('Your session has expired. Please sign in again.')
 const {data,error}=await supabase.from('school_communication_announcements').insert({
  school_id:schoolId,title:draft.title.trim(),body:draft.body.trim(),audience_type:draft.audience_type,
  class_id:draft.audience_type==='class'?draft.class_id:null,priority:draft.priority,
  expires_at:draft.expires_at||null,status:'draft',created_by:userId,updated_by:userId
 }).select('id').single()
 if(error)throw error
 return data.id as string
}
export async function updateSchoolAnnouncementStatus(schoolId:string,id:string,status:CommunicationStatus){
 const {data:userResult}=await supabase.auth.getUser()
 const {error}=await supabase.from('school_communication_announcements').update({status,publish_at:status==='published'?new Date().toISOString():null,updated_by:userResult.user?.id||null,updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id)
 if(error)throw error
}
export async function markSchoolAnnouncementRead(schoolId:string,id:string){
 const {data:userResult}=await supabase.auth.getUser()
 const userId=userResult.user?.id
 if(!userId)throw new Error('Your session has expired. Please sign in again.')
 const {error}=await supabase.from('school_communication_announcement_reads').upsert({school_id:schoolId,announcement_id:id,user_id:userId},{onConflict:'announcement_id,user_id',ignoreDuplicates:true})
 if(error)throw error
}
