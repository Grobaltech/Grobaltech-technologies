import { supabase } from '../../../../lib/supabase'

export type BoardingHouse={id:string;name:string;house_code:string|null;gender:string|null;description:string|null;active:boolean}
export type BoardingRoom={id:string;house_id:string;name:string;floor_label:string|null;room_type:string;capacity:number;active:boolean}
export type BoardingBed={id:string;room_id:string;bed_label:string;active:boolean}
export type BoardingStudent={id:string;admission_no:string|null;name:string}
export type BoardingAllocation={id:string;student_id:string;bed_id:string;allocated_from:string;allocated_until:string|null;status:string;notes:string|null;student?:BoardingStudent;bed?:BoardingBed;room?:BoardingRoom;house?:BoardingHouse}
export type BoardingLeave={id:string;student_id:string;leave_from:string;expected_return:string;actual_return:string|null;destination:string|null;reason:string;status:string;guardian_contact:string|null;student?:BoardingStudent}
export type BoardingRollCall={id:string;house_id:string|null;recorded_on:string;session:string;notes:string|null;entries?:{student_id:string;status:string;remarks:string|null;student?:BoardingStudent}[]}
export async function loadBoardingData(schoolId:string){
 const [h,r,b,a,l,rc,students]=await Promise.all([
  supabase.from('school_boarding_houses').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_boarding_rooms').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_boarding_beds').select('*').eq('school_id',schoolId).order('bed_label'),
  supabase.from('school_boarding_allocations').select('*').eq('school_id',schoolId).eq('status','active').order('allocated_from',{ascending:false}),
  supabase.from('school_boarding_leave_requests').select('*').eq('school_id',schoolId).order('leave_from',{ascending:false}).limit(300),
  supabase.from('school_boarding_roll_calls').select('*').eq('school_id',schoolId).order('recorded_on',{ascending:false}).limit(100),
  supabase.from('students').select('id,person_id,admission_no,boarding').eq('school_id',schoolId).eq('boarding',true).order('admission_no')
 ])
 for(const x of [h,r,b,a,l,rc,students])if(x.error)throw x.error
 const peopleIds=(students.data||[]).map(x=>x.person_id)
 const people=peopleIds.length?await supabase.from('persons').select('id,first_name,other_names,last_name').eq('school_id',schoolId).in('id',peopleIds):{data:[],error:null}
 if(people.error)throw people.error
 const learners:BoardingStudent[]=(students.data||[]).map(s=>{const p=(people.data||[]).find(x=>x.id===s.person_id);return{id:s.id,admission_no:s.admission_no,name:[p?.first_name,p?.other_names,p?.last_name].filter(Boolean).join(' ')}})
 const houses=h.data as BoardingHouse[],rooms=r.data as BoardingRoom[],beds=b.data as BoardingBed[]
 const allocations:BoardingAllocation[]=(a.data||[]).map(x=>({...x,student:learners.find(s=>s.id===x.student_id),bed:beds.find(y=>y.id===x.bed_id),room:rooms.find(y=>y.id===beds.find(z=>z.id===x.bed_id)?.room_id),house:houses.find(y=>y.id===rooms.find(z=>z.id===beds.find(q=>q.id===x.bed_id)?.room_id)?.house_id)}))
 const leaves:BoardingLeave[]=(l.data||[]).map(x=>({...x,student:learners.find(s=>s.id===x.student_id)}))
 const rollCalls:BoardingRollCall[]=(rc.data||[]).map(x=>({...x,entries:[]}))
 return {houses,rooms,beds,allocations,leaves,rollCalls,students:learners}
}
export async function createBoardingHouse(schoolId:string,input:{name:string;house_code:string;gender:string;description:string}){const {error}=await supabase.from('school_boarding_houses').insert({school_id:schoolId,...input,house_code:input.house_code||null,gender:input.gender||null,description:input.description||null});if(error)throw error}
export async function createBoardingRoom(schoolId:string,input:{house_id:string;name:string;floor_label:string;room_type:string;capacity:number}){const {error}=await supabase.from('school_boarding_rooms').insert({school_id:schoolId,...input,floor_label:input.floor_label||null});if(error)throw error}
export async function createBoardingBeds(schoolId:string,roomId:string,labels:string[]){const rows=labels.map(bed_label=>({school_id:schoolId,room_id:roomId,bed_label:bed_label.trim()})).filter(x=>x.bed_label);if(!rows.length)throw new Error('Enter at least one bed label');const {error}=await supabase.from('school_boarding_beds').insert(rows);if(error)throw error}
export async function allocateBoardingBed(schoolId:string,studentId:string,bedId:string,from:string,notes:string){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_boarding_allocations').insert({school_id:schoolId,student_id:studentId,bed_id:bedId,allocated_from:from||new Date().toISOString().slice(0,10),allocated_by:user.user?.id||null,notes:notes||null});if(error)throw error}
export async function endBoardingAllocation(schoolId:string,id:string){const {error}=await supabase.from('school_boarding_allocations').update({status:'ended',allocated_until:new Date().toISOString().slice(0,10),updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id).eq('status','active');if(error)throw error}
export async function createBoardingLeave(schoolId:string,input:{student_id:string;leave_from:string;expected_return:string;destination:string;reason:string;guardian_contact:string}){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_boarding_leave_requests').insert({school_id:schoolId,...input,requested_by:user.user?.id||null,destination:input.destination||null,guardian_contact:input.guardian_contact||null});if(error)throw error}
export async function decideBoardingLeave(schoolId:string,id:string,status:'approved'|'rejected'){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_boarding_leave_requests').update({status,decided_by:user.user?.id||null,decided_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id).eq('status','pending');if(error)throw error}
export async function recordBoardingReturn(schoolId:string,id:string){const {error}=await supabase.from('school_boarding_leave_requests').update({status:'returned',actual_return:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id).eq('status','approved');if(error)throw error}
export async function saveBoardingRollCall(schoolId:string,houseId:string,date:string,session:string,entries:{student_id:string;status:string;remarks:string}[]){const {data:user}=await supabase.auth.getUser();const {data:roll,error}=await supabase.from('school_boarding_roll_calls').insert({school_id:schoolId,house_id:houseId||null,recorded_on:date,session,recorded_by:user.user?.id||null}).select('id').single();if(error)throw error;const {error:entryError}=await supabase.from('school_boarding_roll_call_entries').insert(entries.map(x=>({...x,school_id:schoolId,roll_call_id:roll.id,remarks:x.remarks||null})));if(entryError)throw entryError}
