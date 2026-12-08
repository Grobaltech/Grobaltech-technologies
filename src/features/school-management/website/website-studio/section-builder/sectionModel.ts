export type WebsiteItem = { id:string; title:string; subtitle:string; body:string; imageUrl:string; meta:string; price:string; buttonText:string; buttonUrl:string; textAnimation?:string; imageEffect?:string; animationDelay?:number }
export type WebsiteSection = { id:string; type:string; visible:boolean; eyebrow:string; title:string; body:string; imageUrl:string; buttonText:string; buttonUrl:string; items?:WebsiteItem[]; background?:string; layout?:string; slider?:{effect:string;speed:number;autoplay:boolean;delay:number;navigation:boolean;pagination:boolean} }
export type WebsitePage = { id:string; title:string; slug:string; status:'draft'|'published'; page_content:{sections?:WebsiteSection[]}; sort_order:number }
export type Props = { schoolId:string; schoolName:string; schoolSlug:string; primaryColor:string }

export const presets = [
 ['topbar','Announcement / contact bar'],['header','Header and navigation'],['hero','Hero slider'],['about','About / introduction'],['counters','School statistics'],['features','Services and features'],['classes','Programmes and classes'],['teachers','Teachers and team'],['gallery','Activities and gallery'],['events','Events and schedule'],['testimonials','Parent testimonials'],['faq','Guide and FAQs'],['blog','Latest news and articles'],['admissions','Admissions call to action'],['contact','Contact and enrolment'],['footer','Website footer']
]
const copy:Record<string,string[]> = {
 topbar:['WELCOME TO OUR SCHOOL','A place to learn, play and grow','Phone, email and announcements for families.'],
 header:['SCHOOL IDENTITY','Your school name','Home · About · Programmes · Admissions · Contact'],
 hero:['LEARNING BEGINS WITH WONDER','We prepare your child for life','A joyful place where every child is known, supported and inspired to grow.'],
 about:['PART OF THE FAMILY','Your child will take the lead in learning','Introduce your school, your story and your learning philosophy.'],
 counters:['GROWING TOGETHER','A community built around every child','Highlight your school statistics and milestones.'],
 features:['WHY FAMILIES CHOOSE US','Everything children need to thrive','Active learning · Child care · Healthy meals · Secure environment'],
 classes:['OUR PROGRAMMES','Learning for every stage','Show age ranges, class details, fees, available places and session times.'],
 teachers:['OUR PEOPLE','Meet our caring teachers','Introduce the people who nurture, guide and support every learner.'],
 gallery:['LIFE AT SCHOOL','Little moments, big discoveries','Share activities, classrooms, celebrations and outdoor learning.'],
 events:['SCHOOL CALENDAR','What is happening at school','Share upcoming events, open days and important dates.'],
 testimonials:['FAMILY STORIES','What parents say about us','Share authentic feedback from your school community.'],
 faq:['PARENT GUIDE','Questions parents often ask','Answer questions about age groups, readiness, routines and admissions.'],
 blog:['LATEST NEWS','News from our school','Publish announcements, stories and useful updates for families.'],
 admissions:['YOUR JOURNEY STARTS HERE','Give your child a joyful start','Invite families to visit, enquire or begin an application.'],
 contact:['GET IN TOUCH','We would love to hear from you','Add your phone, email, address and enrolment enquiry details.'],
 footer:['STAY CONNECTED','Growing together, every day','Add your address, contact information, social links and copyright.']
}
const starterTypes=['topbar','header','hero','about','counters','features','classes','teachers','gallery','events','testimonials','faq','admissions','contact','footer']
const defaultItems:Record<string,Array<Partial<WebsiteItem>>> = {
 hero:[
  {title:'We prepare your child for life',subtitle:'A wonderful place to begin',body:'A caring, joyful environment where curiosity leads the way and every little learner can flourish.',imageUrl:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=1800&q=85',buttonText:'Explore our programmes',buttonUrl:'#programmes'},
  {title:'Every child deserves to shine',subtitle:'Learning through discovery',body:'Play, creativity and thoughtful guidance help children build confidence for every new adventure.',imageUrl:'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=85',buttonText:'Meet our teachers',buttonUrl:'#teachers'},
  {title:'A happy start. A bright future.',subtitle:'Growing together every day',body:'Partner with a school that welcomes families and celebrates each child’s unique journey.',imageUrl:'https://images.unsplash.com/photo-1472162072942-cd5147eb3902?auto=format&fit=crop&w=1800&q=85',buttonText:'Apply today',buttonUrl:'#contact'}
 ],
 counters:[{title:'Outdoor activities',meta:'Weekly opportunities'},{title:'Loving teachers',meta:'A caring team'},{title:'Happy learners',meta:'Growing every day'},{title:'Years of care',meta:'Our school journey'}],
 features:[{title:'Active learning',body:'Children learn by exploring, creating, asking questions and trying new things.'},{title:'Child care',body:'A warm, attentive environment where every child feels safe and valued.'},{title:'Healthy meals',body:'Thoughtful meal routines that support wellbeing and healthy habits.'},{title:'Secure environment',body:'Clear safeguarding practices and a welcoming campus for families.'}],
 classes:[{title:'Playgroup',subtitle:'2–3 years',body:'A gentle introduction to routines, friendships, language and sensory play.',meta:'Morning and afternoon sessions',price:'Contact us for fees'},{title:'Nursery',subtitle:'3–4 years',body:'Creative early learning through stories, music, movement and discovery.',meta:'Morning and full-day options',price:'Contact us for fees'},{title:'Kindergarten',subtitle:'4–5 years',body:'Building confidence, early literacy, numeracy and school readiness.',meta:'Flexible session times',price:'Contact us for fees'}],
 teachers:[{title:'Our caring teachers',subtitle:'Early years educators',body:'Meet the people who guide, encourage and celebrate every learner.',imageUrl:'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?auto=format&fit=crop&w=900&q=80'}],
 gallery:[{title:'Learning through play',imageUrl:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=900&q=80'},{title:'Creative discoveries',imageUrl:'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=900&q=80'},{title:'Our learning spaces',imageUrl:'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=80'}],
 events:[{title:'Parent open day',subtitle:'Meet our team',meta:'Add event date and time',body:'Invite prospective families to tour the school and ask questions.'},{title:'Family celebration',subtitle:'Together at school',meta:'Add event date and time',body:'Share a special date with learners, parents and teachers.'}],
 testimonials:[{title:'A wonderful place to grow',subtitle:'Parent / Guardian',body:'Add an authentic parent review here. Only publish feedback shared with permission.'},{title:'We feel part of the family',subtitle:'Parent / Guardian',body:'Add another approved testimonial from your school community.'}],
 faq:[{title:'What age can my child start preschool?',body:'Add your school’s entry age and placement guidance.'},{title:'Can my child settle in gradually?',body:'Explain your settling-in process and how teachers support new learners.'},{title:'What should my child bring?',body:'List the items families should prepare for the school day.'}],
 about:[{title:'A caring place to belong',body:'Explain what makes your school community special.'},{title:'Learning for life',body:'Describe the values and approach that guide your teaching.'}],
 blog:[{title:'A day of discovery at school',subtitle:'School news',body:'Share a short introduction to a recent school activity.'},{title:'Helping children learn through play',subtitle:'Parent guide',body:'Share practical learning ideas and updates for families.'}]
}
export function slugify(value:string){return value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
export function makeItem(value:Partial<WebsiteItem>={}):WebsiteItem{return{id:crypto.randomUUID(),title:value.title||'New item',subtitle:value.subtitle||'',body:value.body||'',imageUrl:value.imageUrl||'',meta:value.meta||'',price:value.price||'',buttonText:value.buttonText||'',buttonUrl:value.buttonUrl||''}}
export function makeSection(type:string):WebsiteSection {
 const values=copy[type]||copy.about
 return {id:crypto.randomUUID(),type,visible:true,eyebrow:values[0],title:values[1],body:values[2],imageUrl:'',buttonText:type==='hero'||type==='admissions'?'Apply today':type==='footer'?'Start Registration':'',buttonUrl:'#admissions',background:'light',layout:'grid',slider:type==='hero'?{effect:'fade',speed:800,autoplay:true,delay:5800,navigation:true,pagination:true}:undefined,items:(type==='footer'?makeFooterItems():(defaultItems[type]||[]).map(item=>makeItem(item)))}
}
export function makeFooterItems():WebsiteItem[]{
 return [
  {id:crypto.randomUUID(),title:'School gallery photo 1',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:crypto.randomUUID(),title:'School gallery photo 2',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:crypto.randomUUID(),title:'School gallery photo 3',subtitle:'',body:'',imageUrl:'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=500&q=80',meta:'gallery',price:'',buttonText:'',buttonUrl:''},
  {id:crypto.randomUUID(),title:'Monday to Friday',subtitle:'8:30am – 2:00pm',body:'',imageUrl:'',meta:'hours',price:'',buttonText:'',buttonUrl:''},
  {id:crypto.randomUUID(),title:'Saturday, Sunday',subtitle:'Closed',body:'',imageUrl:'',meta:'hours',price:'',buttonText:'',buttonUrl:''},
  ...['Volunteer','Advocate','Partner','Sponsor','Advertise','Join or Renew','Membership Options','Families Membership','Contact Us'].map(title=>({id:crypto.randomUUID(),title,subtitle:'',body:'',imageUrl:'',meta:'service',price:'',buttonText:'',buttonUrl:'#contact'})),
  ...['Facebook','Instagram','Twitter','YouTube'].map(title=>({id:crypto.randomUUID(),title,subtitle:'',body:'',imageUrl:'',meta:'social',price:'',buttonText:'',buttonUrl:''}))
 ]
}
export function makeStarterSections(){return starterTypes.map(type=>{const section=makeSection(type);return type==='footer'?{...section,items:makeFooterItems()}:section})}
