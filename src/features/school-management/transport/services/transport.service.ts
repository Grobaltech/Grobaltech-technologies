import { supabase } from '../../../../lib/supabase'

export type TransportVehicle={id:string;registration_number:string;make:string|null;model:string|null;vehicle_type:string;capacity:number;insurance_expires_on:string|null;inspection_expires_on:string|null;active:boolean;notes:string|null}
export type TransportRoute={id:string;name:string;route_code:string|null;direction:string;description:string|null;active:boolean}
export type TransportStop={id:string;route_id:string;name:string;sequence_number:number;pickup_time:string|null;dropoff_time:string|null;landmark:string|null;active:boolean}
export type TransportLearner={id:string;admission_no:string|null;name:string}
export type TransportAssignment={id:string;vehicle_id:string;route_id:string;driver_user_id:string;attendant_user_id:string|null;starts_on:string;ends_on:string|null;active:boolean}
export type TransportAllocation={id:string;student_id:string;route_id:string;stop_id:string;monthly_fee:number;pickup_required:boolean;dropoff_required:boolean;status:string;guardian_contact:string|null}
export type TransportTrip={id:string;route_id:string;vehicle_id:string;assignment_id:string|null;trip_date:string;trip_type:string;status:string;started_at:string|null;completed_at:string|null;odometer_start:number|null;odometer_end:number|null;notes:string|null}
export type TransportInspection={id:string;vehicle_id:string;inspected_on:string;outcome:string;defects:string|null;follow_up_due:string|null;odometer:number|null}
export type TransportStaff={user_id:string;role:string}
export async function loadTransportData(schoolId:string){
 const [v,r,s,a,l,t,i,m,students]=await Promise.all([
  supabase.from('school_transport_vehicles').select('*').eq('school_id',schoolId).order('registration_number'),
  supabase.from('school_transport_routes').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_transport_stops').select('*').eq('school_id',schoolId).order('sequence_number'),
  supabase.from('school_transport_assignments').select('*').eq('school_id',schoolId).eq('active',true).order('starts_on',{ascending:false}),
  supabase.from('school_transport_learner_allocations').select('*').eq('school_id',schoolId).eq('status','active').order('created_at',{ascending:false}),
  supabase.from('school_transport_trips').select('*').eq('school_id',schoolId).order('trip_date',{ascending:false}).limit(100),
  supabase.from('school_transport_inspections').select('*').eq('school_id',schoolId).order('inspected_on',{ascending:false}).limit(100),
  supabase.from('school_members').select('user_id,role').eq('school_id',schoolId).eq('active',true).in('role',['driver','transport_attendant']),
  supabase.from('students').select('id,person_id,admission_no').eq('school_id',schoolId).order('admission_no')
 ])
 for(const x of [v,r,s,a,l,t,i,m,students])if(x.error)throw x.error
 const ids=(students.data||[]).map(x=>x.person_id)
 const people=ids.length?await supabase.from('persons').select('id,first_name,other_names,last_name').eq('school_id',schoolId).in('id',ids):{data:[],error:null}
 if(people.error)throw people.error
 const learners:TransportLearner[]=(students.data||[]).map(x=>{const p=(people.data||[]).find(y=>y.id===x.person_id);return{id:x.id,admission_no:x.admission_no,name:[p?.first_name,p?.other_names,p?.last_name].filter(Boolean).join(' ')}})
 return {vehicles:v.data as TransportVehicle[],routes:r.data as TransportRoute[],stops:s.data as TransportStop[],assignments:a.data as TransportAssignment[],allocations:l.data as TransportAllocation[],trips:t.data as TransportTrip[],inspections:i.data as TransportInspection[],staff:m.data as TransportStaff[],learners}
}
export async function createTransportVehicle(schoolId:string,x:Partial<TransportVehicle>){const {error}=await supabase.from('school_transport_vehicles').insert({...x,school_id:schoolId});if(error)throw error}
export async function createTransportRoute(schoolId:string,x:{name:string;route_code:string;direction:string;description:string}){const {error}=await supabase.from('school_transport_routes').insert({...x,school_id:schoolId,route_code:x.route_code||null,description:x.description||null});if(error)throw error}
export async function createTransportStop(schoolId:string,x:{route_id:string;name:string;sequence_number:number;pickup_time:string;dropoff_time:string;landmark:string}){const {error}=await supabase.from('school_transport_stops').insert({...x,school_id:schoolId,pickup_time:x.pickup_time||null,dropoff_time:x.dropoff_time||null,landmark:x.landmark||null});if(error)throw error}
export async function assignTransportCrew(schoolId:string,x:{vehicle_id:string;route_id:string;driver_user_id:string;attendant_user_id:string;starts_on:string}){const {error}=await supabase.from('school_transport_assignments').insert({...x,school_id:schoolId,attendant_user_id:x.attendant_user_id||null});if(error)throw error}
export async function allocateTransportLearner(schoolId:string,x:{student_id:string;route_id:string;stop_id:string;guardian_contact:string;monthly_fee:number;pickup_required:boolean;dropoff_required:boolean}){const {error}=await supabase.from('school_transport_learner_allocations').insert({...x,school_id:schoolId,guardian_contact:x.guardian_contact||null});if(error)throw error}
export async function createTransportTrip(schoolId:string,x:{route_id:string;vehicle_id:string;assignment_id:string;trip_date:string;trip_type:string;odometer_start:string;notes:string}){const {data:user}=await supabase.auth.getUser();const {data,error}=await supabase.from('school_transport_trips').insert({...x,school_id:schoolId,assignment_id:x.assignment_id||null,odometer_start:x.odometer_start===''?null:Number(x.odometer_start),recorded_by:user.user?.id||null,status:'in_progress',started_at:new Date().toISOString()}).select('id').single();if(error)throw error;return data.id as string}
export async function saveTransportManifest(schoolId:string,tripId:string,entries:{student_id:string;status:string;remarks:string}[]){const {data:user}=await supabase.auth.getUser();const rows=entries.map(x=>({...x,school_id:schoolId,trip_id:tripId,marked_at:x.status==='not_marked'?null:new Date().toISOString(),marked_by:user.user?.id||null,remarks:x.remarks||null}));const {error}=await supabase.from('school_transport_trip_entries').upsert(rows,{onConflict:'school_id,trip_id,student_id'});if(error)throw error}
export async function completeTransportTrip(schoolId:string,tripId:string,odometerEnd:string,notes:string){const {error}=await supabase.from('school_transport_trips').update({status:'completed',completed_at:new Date().toISOString(),odometer_end:odometerEnd===''?null:Number(odometerEnd),notes:notes||null,updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',tripId).eq('status','in_progress');if(error)throw error}
export async function createTransportInspection(schoolId:string,x:{vehicle_id:string;inspected_on:string;odometer:string;outcome:string;defects:string;follow_up_due:string;checklist:Record<string,boolean>}){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_transport_inspections').insert({...x,school_id:schoolId,odometer:x.odometer===''?null:Number(x.odometer),follow_up_due:x.follow_up_due||null,defects:x.defects||null,inspected_by:user.user?.id||null});if(error)throw error}
