-- Uganda curriculum engine: versioned learning frameworks, centrally managed catalogue,
-- automatic school class provisioning, school-selected subject offerings and ECCE observations.

insert into public.sections(code,name,ordinal) values
 ('early_childhood','Early Childhood / ECCE',1),('primary','Primary',2),('secondary','Secondary',3)
on conflict(code) do update set name=excluded.name, ordinal=excluded.ordinal;

insert into public.cycles(code,name,section_code,ordinal,completion_kind) values
 ('nursery','Nursery / Pre-Primary ECCE','early_childhood',1,'graduation_certificate'),
 ('primary','Primary','primary',2,'ple'),
 ('o_level','Ordinary Level','secondary',3,'uce'),
 ('a_level','Advanced Level','secondary',4,'uace')
on conflict(code) do update set name=excluded.name,section_code=excluded.section_code,ordinal=excluded.ordinal,completion_kind=excluded.completion_kind;

insert into public.levels(code,name,cycle_code,ordinal,next_level_code,is_cycle_final) values
 ('BABY','Baby Class','nursery',1,'MIDDLE',false),
 ('MIDDLE','Middle Class','nursery',2,'TOP',false),
 ('TOP','Top Class','nursery',3,null,true),
 ('P1','Primary 1','primary',4,'P2',false),('P2','Primary 2','primary',5,'P3',false),
 ('P3','Primary 3','primary',6,'P4',false),('P4','Primary 4','primary',7,'P5',false),
 ('P5','Primary 5','primary',8,'P6',false),('P6','Primary 6','primary',9,'P7',false),('P7','Primary 7','primary',10,null,true),
 ('S1','Senior 1','o_level',11,'S2',false),('S2','Senior 2','o_level',12,'S3',false),
 ('S3','Senior 3','o_level',13,'S4',false),('S4','Senior 4','o_level',14,null,true),
 ('S5','Senior 5','a_level',15,'S6',false),('S6','Senior 6','a_level',16,null,true)
on conflict(code) do update set name=excluded.name,cycle_code=excluded.cycle_code,ordinal=excluded.ordinal,next_level_code=excluded.next_level_code,is_cycle_final=excluded.is_cycle_final;

alter table public.levels add column if not exists age_min_months integer;
alter table public.levels add column if not exists age_max_months integer;
alter table public.levels drop constraint if exists levels_age_range_check;
alter table public.levels add constraint levels_age_range_check
 check(age_min_months is null or age_max_months is null or age_max_months>=age_min_months);
update public.levels set age_min_months=36,age_max_months=47 where code='BABY';
update public.levels set age_min_months=48,age_max_months=59 where code='MIDDLE';
update public.levels set age_min_months=60,age_max_months=71 where code='TOP';

create table if not exists public.curriculum_frameworks (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 name text not null,
 section_code text not null references public.sections(code),
 version text not null,
 effective_from date,
 effective_to date,
 is_current boolean not null default false,
 assessment_model text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.curriculum_learning_areas (
 id uuid primary key default gen_random_uuid(),
 framework_id uuid not null references public.curriculum_frameworks(id) on delete cascade,
 code text not null,
 name text not null,
 description text,
 ordinal integer not null,
 unique(framework_id,code),
 unique(id,framework_id)
);
create table if not exists public.curriculum_subjects (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 name text not null,
 category text not null default 'core',
 description text,
 is_active boolean not null default true
);
create table if not exists public.curriculum_level_items (
 id uuid primary key default gen_random_uuid(),
 framework_id uuid not null references public.curriculum_frameworks(id) on delete cascade,
 level_code text not null references public.levels(code),
 item_type text not null check(item_type in ('learning_area','subject')),
 learning_area_id uuid references public.curriculum_learning_areas(id) on delete cascade,
 subject_id uuid references public.curriculum_subjects(id) on delete cascade,
 is_compulsory boolean not null default false,
 is_examined boolean not null default false,
 group_code text,
 ordinal integer not null default 0,
 check ((item_type='learning_area' and learning_area_id is not null and subject_id is null)
     or (item_type='subject' and subject_id is not null and learning_area_id is null)),
 unique(framework_id,level_code,item_type,learning_area_id,subject_id)
);
create unique index if not exists curriculum_level_items_area_unique
 on public.curriculum_level_items(framework_id,level_code,learning_area_id)
 where item_type='learning_area';
create unique index if not exists curriculum_level_items_subject_unique
 on public.curriculum_level_items(framework_id,level_code,subject_id)
 where item_type='subject';

create table if not exists public.school_curriculum_frameworks (
 school_id uuid not null references public.schools(id) on delete cascade,
 framework_id uuid not null references public.curriculum_frameworks(id),
 primary key(school_id,framework_id)
);
create table if not exists public.school_subject_offerings (
 school_id uuid not null references public.schools(id) on delete cascade,
 subject_id uuid not null references public.curriculum_subjects(id),
 cycle_code text not null references public.cycles(code),
 enabled boolean not null default true,
 primary key(school_id,subject_id,cycle_code)
);
create table if not exists public.school_learning_area_offerings (
 school_id uuid not null references public.schools(id) on delete cascade,
 learning_area_id uuid not null references public.curriculum_learning_areas(id) on delete cascade,
 enabled boolean not null default true,
 primary key(school_id,learning_area_id)
);
create table if not exists public.school_academic_settings (
 school_id uuid primary key references public.schools(id) on delete cascade,
 primary_medium_of_instruction text not null default 'local_language'
   check(primary_medium_of_instruction in ('local_language','english','bilingual')),
 local_language_code text references public.curriculum_subjects(code),
 updated_at timestamptz not null default now()
);
create table if not exists public.school_subject_combinations (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 code text not null,
 name text not null,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(school_id,code),
 unique(id,school_id)
);
create table if not exists public.school_subject_combination_items (
 school_id uuid not null,
 combination_id uuid not null,
 subject_id uuid not null references public.curriculum_subjects(id),
 subject_role text not null default 'principal' check(subject_role in ('principal','subsidiary')),
 primary key(combination_id,subject_id),
 foreign key(combination_id,school_id) references public.school_subject_combinations(id,school_id) on delete cascade
);

create table if not exists public.student_competency_observations (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null,
 learning_area_id uuid not null references public.curriculum_learning_areas(id),
 observed_on date not null default current_date,
 competency text not null,
 observation text,
 progress_level text not null check(progress_level in ('emerging','developing','achieved','needs_support')),
 evidence_url text,
 observed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 foreign key(student_id,school_id) references public.students(id,school_id)
);

insert into public.curriculum_frameworks(code,name,section_code,version,effective_from,is_current,assessment_model) values
 ('ug-ecce','Uganda Early Childhood Care and Education Learning Framework','early_childhood','Reviewed framework (school-configurable)',date '2025-01-01',true,'play_based_observation'),
 ('ug-primary','Uganda Primary Curriculum','primary','NCDC curriculum framework',date '2020-01-01',true,'continuous_and_summative'),
 ('ug-secondary','Uganda Lower and Upper Secondary Curriculum','secondary','NCDC curriculum framework',date '2020-01-01',true,'competency_and_examinations')
on conflict(code) do update set name=excluded.name,version=excluded.version,is_current=true,assessment_model=excluded.assessment_model;

-- ECCE's seven holistic learning areas. Local language and English are emphases within literacy,
-- not separate examination subjects. Creative expression includes music, dance, drama and art.
with f as (select id from public.curriculum_frameworks where code='ug-ecce')
insert into public.curriculum_learning_areas(framework_id,code,name,description,ordinal)
select f.id,v.code,v.name,v.description,v.ordinal from f cross join (values
 ('LITERACY_COMMUNICATION','Literacy and Communication Skill Development','Early listening, speaking, pre-reading and pre-writing in local language and English',1),
 ('MATHEMATICS','Mathematics','Early mathematical concepts through play and daily experiences',2),
 ('SPIRITUAL_MORAL','Spiritual and Moral Development','Values, character and moral awareness',3),
 ('PHYSICAL_HEALTH_NUTRITION','Physical, Health and Nutrition Development','Movement, hygiene, healthy habits and nutrition',4),
 ('ENVIRONMENT','Interacting with the Environment','Exploring the natural, social and physical surroundings',5),
 ('PERSONAL_SOCIAL','Personal and Social Development','Relationships, sharing, emotional skills and social interaction',6),
 ('CREATIVE_CULTURAL','Creative and Cultural Expression','Music, dance, drama, art, craft and cultural appreciation',7)
) v(code,name,description,ordinal)
on conflict(framework_id,code) do update set name=excluded.name,description=excluded.description,ordinal=excluded.ordinal;

-- Centrally owned subject catalogue; schools only select the subjects they actually offer.
insert into public.curriculum_subjects(code,name,category) values
 ('ENG','English Language','core'),('MATH','Mathematics','core'),('HIST','History and Political Education','core'),
 ('GEO','Geography','core'),('PHY','Physics','core'),('CHEM','Chemistry','core'),('BIO','Biology','core'),
 ('CRE','Christian Religious Education','religious_education'),('IRE','Islamic Religious Education','religious_education'),
 ('ENT','Entrepreneurship Education','core'),('KIS','Kiswahili','core'),('PE','Physical Education','core'),
 ('LIT','Literature in English','elective'),('LUG','Luganda','language'),('LUSL','Uganda Sign Language','language'),
 ('FRE','French','language'),('GER','German','language'),('ARA','Arabic','language'),('LAT','Latin','language'),('CHI','Chinese','language'),
 ('ART','Art and Design','elective'),('PAD','Performing Arts','elective'),('AGR','Agriculture','elective'),
 ('NFT','Nutrition and Food Technology','elective'),('ICT','Information and Communication Technology','elective'),
 ('TD','Technology and Design','elective'),('PREV','Pre-vocational Studies','elective'),
 ('SST','Social Studies','primary'),('SCI','Integrated Science','primary'),('CAPE','Creative Arts and Physical Education','primary'),
 ('LIT1','Literacy I','primary'),('LIT2','Literacy II','primary'),('NEWS','News and Oral Communication','primary'),('LOCAL_LANG','Local Language','primary'),
 ('GP','General Paper','subsidiary'),('SUBMATH','Subsidiary Mathematics','subsidiary'),('SUBICT','Subsidiary ICT','subsidiary'),
 ('PRINC_IP','Principal ICT','a_level'),
 ('GENSCI','General Science','core'),('ATESO','Ateso','language'),('DHOP','Dhopadhola','language'),
 ('LEB_ACOLI','Leb Acoli','language'),('LEBLANGO','Leblango','language'),('LUGBARATI','Lugbarati','language'),
 ('LUMASAABA','Lumasaaba','language'),('LUSOGA','Lusoga','language'),('RUNYORO','Runyoro-Rutooro','language'),
 ('RUNYANKORE','Runyankore-Rukiga','language'),('CLOTH','Clothing and Textile','a_level'),
 ('ECON','Economics','a_level'),('METAL','Metal Work','a_level'),('MUSIC','Music','a_level'),
 ('TECHDRAW','Technical Drawing','a_level'),('WOOD','Wood Work','a_level')
on conflict(code) do update set name=excluded.name,category=excluded.category,is_active=true;

-- Add the centrally curated optional menu to each secondary year; school offerings determine availability.
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,l.code,'subject',s.id,false,true,'optional',100
from public.curriculum_frameworks f
join public.levels l on f.code='ug-secondary' and l.cycle_code in ('o_level','a_level')
join public.curriculum_subjects s on
 (l.cycle_code='o_level' and s.category in ('core','elective','language','religious_education'))
 or (l.cycle_code='a_level' and s.category in ('core','elective','language','a_level','subsidiary','religious_education'))
where f.code='ug-secondary'
on conflict do nothing;


-- Primary thematic and transition learning areas are distinct from ECCE developmental areas.
with f as (select id from public.curriculum_frameworks where code='ug-primary')
insert into public.curriculum_learning_areas(framework_id,code,name,description,ordinal)
select f.id,v.code,v.name,v.description,v.ordinal from f cross join (values
 ('PRIMARY_LITERACY_I','Literacy I','Early literacy in the local language',1),
 ('PRIMARY_LITERACY_II','Literacy II','Early English literacy',2),
 ('PRIMARY_MATHEMATICS','Mathematics','Mathematical concepts and numeracy',3),
 ('PRIMARY_RELIGIOUS_EDUCATION','Religious Education','CRE or IRE',4),
 ('PRIMARY_PHYSICAL_EDUCATION','Physical Education','Movement and physical development',5),
 ('PRIMARY_CPA','Creative Performing Arts','Art, craft, music, dance and drama',6),
 ('PRIMARY_NEWS','News and Oral Communication','Listening, speaking and news',7),
 ('CAPE_MDD','CAPE 1 – Music, Dance and Drama','Creative performance',8),
 ('CAPE_PE','CAPE 2 – Physical Education','Physical education',9),
 ('CAPE_ART_TECH','CAPE 3 – Art and Technology','Art, craft and technology',10)
) v(code,name,description,ordinal)
on conflict(framework_id,code) do update set name=excluded.name,description=excluded.description,ordinal=excluded.ordinal;

-- Curriculum maps: P1-P3 thematic, P4 transition, P5-P7 subject-based.
with f as (select id from public.curriculum_frameworks where code='ug-primary'),
a as (select id,code from public.curriculum_learning_areas where framework_id=(select id from f)),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,v.item_type,a.id,s.id,v.compulsory,v.examined,v.grp,v.ord
from f cross join (values
 ('P1','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P1','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P1','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P1','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P1','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P1','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P1','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P2','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P2','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P2','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P2','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P2','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P2','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P2','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P3','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P3','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P3','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P3','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P3','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P3','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P3','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P4','subject','ENG',true,false,'transition',1),('P4','subject','MATH',true,false,'transition',2),
 ('P4','subject','SST',true,false,'transition',3),('P4','subject','SCI',true,false,'transition',4),
 ('P4','subject','CRE',true,false,'religious',5),('P4','subject','IRE',true,false,'religious',5),('P4','subject','CAPE',true,false,'transition',6),
 ('P4','subject','LOCAL_LANG',true,false,'transition',7),
 ('P5','subject','ENG',true,false,'upper_primary',1),('P5','subject','MATH',true,false,'upper_primary',2),
 ('P5','subject','SCI',true,false,'upper_primary',3),('P5','subject','SST',true,false,'upper_primary',4),
 ('P5','subject','CRE',true,false,'religious',5),('P5','subject','IRE',true,false,'religious',5),('P5','subject','LOCAL_LANG',true,false,'upper_primary',6),('P5','subject','CAPE',true,false,'upper_primary',7),
 ('P6','subject','ENG',true,false,'upper_primary',1),('P6','subject','MATH',true,false,'upper_primary',2),
 ('P6','subject','SCI',true,false,'upper_primary',3),('P6','subject','SST',true,false,'upper_primary',4),
 ('P6','subject','CRE',true,false,'religious',5),('P6','subject','IRE',true,false,'religious',5),('P6','subject','LOCAL_LANG',true,false,'upper_primary',6),('P6','subject','CAPE',true,false,'upper_primary',7),
 ('P7','subject','ENG',true,true,'ple',1),('P7','subject','MATH',true,true,'ple',2),
 ('P7','subject','SCI',true,true,'ple',3),('P7','subject','SST',true,true,'ple',4),('P7','subject','CRE',true,true,'religious',5),('P7','subject','IRE',true,true,'religious',5),
 ('P7','subject','LOCAL_LANG',false,false,'ple_support',6),('P7','subject','CAPE',false,false,'ple_support',7)
) v(level_code,item_type,item_code,compulsory,examined,grp,ord)
left join a on a.code=v.item_code and v.item_type='learning_area'
left join s on s.code=v.item_code and v.item_type='subject'
where (v.item_type='learning_area' and a.id is not null) or (v.item_type='subject' and s.id is not null)
on conflict do nothing;

-- CAPE's three learning areas are separately assessable in upper primary.
with f as (select id from public.curriculum_frameworks where code='ug-primary'),
a as (select id,code from public.curriculum_learning_areas where framework_id=(select id from f))
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'learning_area',a.id,true,false,'cape_learning_area',v.ord
from f cross join (values
 ('P4','CAPE_MDD',1),('P4','CAPE_PE',2),('P4','CAPE_ART_TECH',3),
 ('P5','CAPE_MDD',1),('P5','CAPE_PE',2),('P5','CAPE_ART_TECH',3),
 ('P6','CAPE_MDD',1),('P6','CAPE_PE',2),('P6','CAPE_ART_TECH',3),
 ('P7','CAPE_MDD',1),('P7','CAPE_PE',2),('P7','CAPE_ART_TECH',3)
) v(level_code,code,ord) join a on a.code=v.code
on conflict do nothing;

-- Nursery levels use the same developmental framework, not subjects or formal exams.
with f as (select id from public.curriculum_frameworks where code='ug-ecce')
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,is_compulsory,is_examined,ordinal)
select f.id,l.code,'learning_area',a.id,true,false,a.ordinal
from f cross join public.levels l
join public.curriculum_learning_areas a on a.framework_id=f.id
where l.cycle_code='nursery'
on conflict do nothing;

-- O-Level curriculum varies by phase: S1-S2 compulsory core differs from S3-S4.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,v.compulsory,true,v.grp,v.ord
from f cross join (values
 ('S1','ENG',true,'core',1),('S1','MATH',true,'core',2),('S1','HIST',true,'core',3),('S1','GEO',true,'core',4),('S1','PHY',true,'core',5),('S1','BIO',true,'core',6),('S1','CHEM',true,'core',7),('S1','PE',true,'core',8),('S1','CRE',true,'religious',9),('S1','ENT',true,'core',10),('S1','KIS',true,'core',11),
 ('S2','ENG',true,'core',1),('S2','MATH',true,'core',2),('S2','HIST',true,'core',3),('S2','GEO',true,'core',4),('S2','PHY',true,'core',5),('S2','BIO',true,'core',6),('S2','CHEM',true,'core',7),('S2','PE',true,'core',8),('S2','CRE',true,'religious',9),('S2','ENT',true,'core',10),('S2','KIS',true,'core',11),
 ('S3','ENG',true,'core',1),('S3','MATH',true,'core',2),('S3','HIST',true,'core',3),('S3','GEO',true,'core',4),('S3','PHY',true,'core',5),('S3','BIO',true,'core',6),('S3','CHEM',true,'core',7),
 ('S4','ENG',true,'core',1),('S4','MATH',true,'core',2),('S4','HIST',true,'core',3),('S4','GEO',true,'core',4),('S4','PHY',true,'core',5),('S4','BIO',true,'core',6),('S4','CHEM',true,'core',7)
) v(level_code,code,compulsory,grp,ord) join s on s.code=v.code
on conflict do nothing;

-- Secondary religious education is a choice between CRE and IRE, never both as compulsory papers.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,false,true,'religious',12
from f cross join (values ('S1','IRE'),('S2','IRE'),('S3','CRE'),('S3','IRE'),('S4','CRE'),('S4','IRE')) v(level_code,code)
join s on s.code=v.code on conflict do nothing;

-- General Paper is a compulsory A-Level subsidiary; Subsidiary Mathematics and ICT remain options.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,v.compulsory,true,v.grp,v.ord
from f cross join (values ('S5','GP',true,'subsidiary',50),('S6','GP',true,'subsidiary',50),
 ('S5','SUBMATH',false,'subsidiary',51),('S5','SUBICT',false,'subsidiary',52),
 ('S6','SUBMATH',false,'subsidiary',51),('S6','SUBICT',false,'subsidiary',52)) v(level_code,code,compulsory,grp,ord)
join s on s.code=v.code on conflict do nothing;

-- Subject catalogue available for school selection. The catalogue is centrally controlled;
-- schools choose their own offerings. CRE and IRE are separate choices.
create or replace function public.configure_school_academics(p_school_id uuid,p_cycles text[],p_subject_codes text[] default '{}')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare actor uuid := (select auth.uid()); c text; lv record; made integer:=0; cycle_count integer:=0;
begin
 if actor is null or not (
   public.has_school_role(p_school_id,array['owner','admin']::public.member_role[])
   or exists(select 1 from public.platform_admins pa where pa.user_id=actor and pa.active=true)
 ) then raise exception 'Not authorised to configure this school''s academics' using errcode='42501'; end if;
 if coalesce(cardinality(p_cycles),0)=0 then raise exception 'Select at least one education section' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_cycles) as requested_cycles(cycle_code) where requested_cycles.cycle_code not in ('nursery','primary','o_level','a_level')) then raise exception 'Unsupported education cycle' using errcode='22023'; end if;
 foreach c in array p_cycles loop
  cycle_count:=cycle_count+1;
  insert into public.school_levels(school_id,level_code)
   select p_school_id,l.code from public.levels l where l.cycle_code=c
  on conflict do nothing;
  for lv in select code,name from public.levels where cycle_code=c order by ordinal loop
   insert into public.classes(school_id,level_code,name) values(p_school_id,lv.code,lv.name)
   on conflict(school_id,level_code,name) do nothing;
   if found then made:=made+1; end if;
  end loop;
 end loop;
 -- Select current curriculum frameworks for the requested cycles.
 insert into public.school_curriculum_frameworks(school_id,framework_id)
 select p_school_id,f.id from public.curriculum_frameworks f
 where (f.code='ug-ecce' and 'nursery'=any(p_cycles))
    or (f.code='ug-primary' and 'primary'=any(p_cycles))
    or (f.code='ug-secondary' and ('o_level'=any(p_cycles) or 'a_level'=any(p_cycles)))
 on conflict do nothing;
 -- Turn off previously selected optional subjects when a school changes its offering list.
 update public.school_subject_offerings so set enabled=false
 where so.school_id=p_school_id and so.cycle_code=any(p_cycles)
   and not (so.cycle_code='o_level' and exists(select 1 from public.curriculum_subjects core where core.id=so.subject_id and core.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')))
   and not exists(select 1 from public.curriculum_subjects chosen where chosen.id=so.subject_id and chosen.code=any(p_subject_codes));
 -- The lower-secondary core is provisioned centrally; CRE or IRE is a school choice.
 if 'o_level'=any(p_cycles) then
  if ('CRE'=any(p_subject_codes)) = ('IRE'=any(p_subject_codes)) then
   raise exception 'For O-Level, select either CRE or IRE as the religious education option' using errcode='22023';
  end if;
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,'o_level',true
  from public.curriculum_subjects s
  where s.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')
     or (s.code=any(p_subject_codes) and exists(
       select 1 from public.curriculum_level_items cli join public.levels l on l.code=cli.level_code
       where cli.subject_id=s.id and l.cycle_code='o_level'
     ))
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
  if (select count(*) from public.school_subject_offerings so where so.school_id=p_school_id and so.cycle_code='o_level' and so.enabled)>15 then
   raise exception 'The O-Level school subject menu cannot exceed 15 subjects' using errcode='22023';
  end if;
 end if;
 if 'a_level'=any(p_cycles) then
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,'a_level',true from public.curriculum_subjects s where s.code='GP'
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
 end if;
 -- Save only valid central catalogue entries. Subjects are school offerings, not school-created records.
 if coalesce(cardinality(p_subject_codes),0)>0 then
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,selected_cycles.cycle_code,true
  from unnest(p_subject_codes) as requested(code)
  join public.curriculum_subjects s on s.code=requested.code
  cross join unnest(p_cycles) as selected_cycles(cycle_code)
  where selected_cycles.cycle_code in ('o_level','a_level')
    and exists(
      select 1 from public.curriculum_level_items cli
      join public.levels l on l.code=cli.level_code
      where cli.subject_id=s.id and l.cycle_code=selected_cycles.cycle_code
    )
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
-- Uganda curriculum engine: versioned learning frameworks, centrally managed catalogue,
-- automatic school class provisioning, school-selected subject offerings and ECCE observations.

insert into public.sections(code,name,ordinal) values
 ('early_childhood','Early Childhood / ECCE',1),('primary','Primary',2),('secondary','Secondary',3)
on conflict(code) do update set name=excluded.name, ordinal=excluded.ordinal;

insert into public.cycles(code,name,section_code,ordinal,completion_kind) values
 ('nursery','Nursery / Pre-Primary ECCE','early_childhood',1,'graduation_certificate'),
 ('primary','Primary','primary',2,'ple'),
 ('o_level','Ordinary Level','secondary',3,'uce'),
 ('a_level','Advanced Level','secondary',4,'uace')
on conflict(code) do update set name=excluded.name,section_code=excluded.section_code,ordinal=excluded.ordinal,completion_kind=excluded.completion_kind;

insert into public.levels(code,name,cycle_code,ordinal,next_level_code,is_cycle_final) values
 ('BABY','Baby Class','nursery',1,'MIDDLE',false),
 ('MIDDLE','Middle Class','nursery',2,'TOP',false),
 ('TOP','Top Class','nursery',3,null,true),
 ('P1','Primary 1','primary',4,'P2',false),('P2','Primary 2','primary',5,'P3',false),
 ('P3','Primary 3','primary',6,'P4',false),('P4','Primary 4','primary',7,'P5',false),
 ('P5','Primary 5','primary',8,'P6',false),('P6','Primary 6','primary',9,'P7',false),('P7','Primary 7','primary',10,null,true),
 ('S1','Senior 1','o_level',11,'S2',false),('S2','Senior 2','o_level',12,'S3',false),
 ('S3','Senior 3','o_level',13,'S4',false),('S4','Senior 4','o_level',14,null,true),
 ('S5','Senior 5','a_level',15,'S6',false),('S6','Senior 6','a_level',16,null,true)
on conflict(code) do update set name=excluded.name,cycle_code=excluded.cycle_code,ordinal=excluded.ordinal,next_level_code=excluded.next_level_code,is_cycle_final=excluded.is_cycle_final;

create table if not exists public.curriculum_frameworks (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 name text not null,
 section_code text not null references public.sections(code),
 version text not null,
 effective_from date,
 effective_to date,
 is_current boolean not null default false,
 assessment_model text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.curriculum_learning_areas (
 id uuid primary key default gen_random_uuid(),
 framework_id uuid not null references public.curriculum_frameworks(id) on delete cascade,
 code text not null,
 name text not null,
 description text,
 ordinal integer not null,
 unique(framework_id,code),
 unique(id,framework_id)
);
create table if not exists public.curriculum_subjects (
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 name text not null,
 category text not null default 'core',
 description text,
 is_active boolean not null default true
);
create table if not exists public.curriculum_level_items (
 id uuid primary key default gen_random_uuid(),
 framework_id uuid not null references public.curriculum_frameworks(id) on delete cascade,
 level_code text not null references public.levels(code),
 item_type text not null check(item_type in ('learning_area','subject')),
 learning_area_id uuid references public.curriculum_learning_areas(id) on delete cascade,
 subject_id uuid references public.curriculum_subjects(id) on delete cascade,
 is_compulsory boolean not null default false,
 is_examined boolean not null default false,
 group_code text,
 ordinal integer not null default 0,
 check ((item_type='learning_area' and learning_area_id is not null and subject_id is null)
     or (item_type='subject' and subject_id is not null and learning_area_id is null)),
 unique(framework_id,level_code,item_type,learning_area_id,subject_id)
);
create unique index if not exists curriculum_level_items_area_unique
 on public.curriculum_level_items(framework_id,level_code,learning_area_id)
 where item_type='learning_area';
create unique index if not exists curriculum_level_items_subject_unique
 on public.curriculum_level_items(framework_id,level_code,subject_id)
 where item_type='subject';

create table if not exists public.school_curriculum_frameworks (
 school_id uuid not null references public.schools(id) on delete cascade,
 framework_id uuid not null references public.curriculum_frameworks(id),
 primary key(school_id,framework_id)
);
create table if not exists public.school_subject_offerings (
 school_id uuid not null references public.schools(id) on delete cascade,
 subject_id uuid not null references public.curriculum_subjects(id),
 cycle_code text not null references public.cycles(code),
 enabled boolean not null default true,
 primary key(school_id,subject_id,cycle_code)
);
create table if not exists public.school_learning_area_offerings (
 school_id uuid not null references public.schools(id) on delete cascade,
 learning_area_id uuid not null references public.curriculum_learning_areas(id) on delete cascade,
 enabled boolean not null default true,
 primary key(school_id,learning_area_id)
);
create table if not exists public.school_academic_settings (
 school_id uuid primary key references public.schools(id) on delete cascade,
 primary_medium_of_instruction text not null default 'local_language'
   check(primary_medium_of_instruction in ('local_language','english','bilingual')),
 local_language_code text references public.curriculum_subjects(code),
 updated_at timestamptz not null default now()
);
create table if not exists public.school_subject_combinations (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 code text not null,
 name text not null,
 active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(school_id,code),
 unique(id,school_id)
);
create table if not exists public.school_subject_combination_items (
 school_id uuid not null,
 combination_id uuid not null,
 subject_id uuid not null references public.curriculum_subjects(id),
 subject_role text not null default 'principal' check(subject_role in ('principal','subsidiary')),
 primary key(combination_id,subject_id),
 foreign key(combination_id,school_id) references public.school_subject_combinations(id,school_id) on delete cascade
);

create table if not exists public.student_competency_observations (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 student_id uuid not null,
 learning_area_id uuid not null references public.curriculum_learning_areas(id),
 observed_on date not null default current_date,
 competency text not null,
 observation text,
 progress_level text not null check(progress_level in ('emerging','developing','achieved','needs_support')),
 evidence_url text,
 observed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 foreign key(student_id,school_id) references public.students(id,school_id)
);

insert into public.curriculum_frameworks(code,name,section_code,version,effective_from,is_current,assessment_model) values
 ('ug-ecce','Uganda Early Childhood Care and Education Learning Framework','early_childhood','Reviewed framework (school-configurable)',date '2025-01-01',true,'play_based_observation'),
 ('ug-primary','Uganda Primary Curriculum','primary','NCDC curriculum framework',date '2020-01-01',true,'continuous_and_summative'),
 ('ug-secondary','Uganda Lower and Upper Secondary Curriculum','secondary','NCDC curriculum framework',date '2020-01-01',true,'competency_and_examinations')
on conflict(code) do update set name=excluded.name,version=excluded.version,is_current=true,assessment_model=excluded.assessment_model;

-- ECCE's seven holistic learning areas. Local language and English are emphases within literacy,
-- not separate examination subjects. Creative expression includes music, dance, drama and art.
with f as (select id from public.curriculum_frameworks where code='ug-ecce')
insert into public.curriculum_learning_areas(framework_id,code,name,description,ordinal)
select f.id,v.code,v.name,v.description,v.ordinal from f cross join (values
 ('LITERACY_COMMUNICATION','Literacy and Communication Skill Development','Early listening, speaking, pre-reading and pre-writing in local language and English',1),
 ('MATHEMATICS','Mathematics','Early mathematical concepts through play and daily experiences',2),
 ('SPIRITUAL_MORAL','Spiritual and Moral Development','Values, character and moral awareness',3),
 ('PHYSICAL_HEALTH_NUTRITION','Physical, Health and Nutrition Development','Movement, hygiene, healthy habits and nutrition',4),
 ('ENVIRONMENT','Interacting with the Environment','Exploring the natural, social and physical surroundings',5),
 ('PERSONAL_SOCIAL','Personal and Social Development','Relationships, sharing, emotional skills and social interaction',6),
 ('CREATIVE_CULTURAL','Creative and Cultural Expression','Music, dance, drama, art, craft and cultural appreciation',7)
) v(code,name,description,ordinal)
on conflict(framework_id,code) do update set name=excluded.name,description=excluded.description,ordinal=excluded.ordinal;

-- Centrally owned subject catalogue; schools only select the subjects they actually offer.
insert into public.curriculum_subjects(code,name,category) values
 ('ENG','English Language','core'),('MATH','Mathematics','core'),('HIST','History and Political Education','core'),
 ('GEO','Geography','core'),('PHY','Physics','core'),('CHEM','Chemistry','core'),('BIO','Biology','core'),
 ('CRE','Christian Religious Education','religious_education'),('IRE','Islamic Religious Education','religious_education'),
 ('ENT','Entrepreneurship Education','core'),('KIS','Kiswahili','core'),('PE','Physical Education','core'),
 ('LIT','Literature in English','elective'),('LUG','Luganda','language'),('LUSL','Uganda Sign Language','language'),
 ('FRE','French','language'),('GER','German','language'),('ARA','Arabic','language'),('LAT','Latin','language'),('CHI','Chinese','language'),
 ('ART','Art and Design','elective'),('PAD','Performing Arts','elective'),('AGR','Agriculture','elective'),
 ('NFT','Nutrition and Food Technology','elective'),('ICT','Information and Communication Technology','elective'),
 ('TD','Technology and Design','elective'),('PREV','Pre-vocational Studies','elective'),
 ('SST','Social Studies','primary'),('SCI','Integrated Science','primary'),('CAPE','Creative Arts and Physical Education','primary'),
 ('LIT1','Literacy I','primary'),('LIT2','Literacy II','primary'),('NEWS','News and Oral Communication','primary'),('LOCAL_LANG','Local Language','primary'),
 ('GP','General Paper','subsidiary'),('SUBMATH','Subsidiary Mathematics','subsidiary'),('SUBICT','Subsidiary ICT','subsidiary'),
 ('PRINC_IP','Principal ICT','a_level'),
 ('GENSCI','General Science','core'),('ATESO','Ateso','language'),('DHOP','Dhopadhola','language'),
 ('LEB_ACOLI','Leb Acoli','language'),('LEBLANGO','Leblango','language'),('LUGBARATI','Lugbarati','language'),
 ('LUMASAABA','Lumasaaba','language'),('LUSOGA','Lusoga','language'),('RUNYORO','Runyoro-Rutooro','language'),
 ('RUNYANKORE','Runyankore-Rukiga','language'),('CLOTH','Clothing and Textile','a_level'),
 ('ECON','Economics','a_level'),('METAL','Metal Work','a_level'),('MUSIC','Music','a_level'),
 ('TECHDRAW','Technical Drawing','a_level'),('WOOD','Wood Work','a_level')
on conflict(code) do update set name=excluded.name,category=excluded.category,is_active=true;

-- Add the centrally curated optional menu to each secondary year; school offerings determine availability.
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,l.code,'subject',s.id,false,true,'optional',100
from public.curriculum_frameworks f
join public.levels l on f.code='ug-secondary' and l.cycle_code in ('o_level','a_level')
join public.curriculum_subjects s on
 (l.cycle_code='o_level' and s.category in ('core','elective','language','religious_education'))
 or (l.cycle_code='a_level' and s.category in ('core','elective','language','a_level','subsidiary','religious_education'))
where f.code='ug-secondary'
on conflict do nothing;


-- Primary thematic and transition learning areas are distinct from ECCE developmental areas.
with f as (select id from public.curriculum_frameworks where code='ug-primary')
insert into public.curriculum_learning_areas(framework_id,code,name,description,ordinal)
select f.id,v.code,v.name,v.description,v.ordinal from f cross join (values
 ('PRIMARY_LITERACY_I','Literacy I','Early literacy in the local language',1),
 ('PRIMARY_LITERACY_II','Literacy II','Early English literacy',2),
 ('PRIMARY_MATHEMATICS','Mathematics','Mathematical concepts and numeracy',3),
 ('PRIMARY_RELIGIOUS_EDUCATION','Religious Education','CRE or IRE',4),
 ('PRIMARY_PHYSICAL_EDUCATION','Physical Education','Movement and physical development',5),
 ('PRIMARY_CPA','Creative Performing Arts','Art, craft, music, dance and drama',6),
 ('PRIMARY_NEWS','News and Oral Communication','Listening, speaking and news',7),
 ('CAPE_MDD','CAPE 1 – Music, Dance and Drama','Creative performance',8),
 ('CAPE_PE','CAPE 2 – Physical Education','Physical education',9),
 ('CAPE_ART_TECH','CAPE 3 – Art and Technology','Art, craft and technology',10)
) v(code,name,description,ordinal)
on conflict(framework_id,code) do update set name=excluded.name,description=excluded.description,ordinal=excluded.ordinal;

-- Curriculum maps: P1-P3 thematic, P4 transition, P5-P7 subject-based.
with f as (select id from public.curriculum_frameworks where code='ug-primary'),
a as (select id,code from public.curriculum_learning_areas where framework_id=(select id from f)),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,v.item_type,a.id,s.id,v.compulsory,v.examined,v.grp,v.ord
from f cross join (values
 ('P1','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P1','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P1','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P1','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P1','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P1','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P1','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P2','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P2','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P2','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P2','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P2','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P2','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P2','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P3','learning_area','PRIMARY_LITERACY_I',true,false,'thematic',1),('P3','learning_area','PRIMARY_LITERACY_II',true,false,'thematic',2),('P3','learning_area','PRIMARY_MATHEMATICS',true,false,'thematic',3),('P3','learning_area','PRIMARY_RELIGIOUS_EDUCATION',true,false,'thematic',4),('P3','learning_area','PRIMARY_PHYSICAL_EDUCATION',true,false,'thematic',5),('P3','learning_area','PRIMARY_CPA',true,false,'thematic',6),('P3','learning_area','PRIMARY_NEWS',true,false,'thematic',7),
 ('P4','subject','ENG',true,false,'transition',1),('P4','subject','MATH',true,false,'transition',2),
 ('P4','subject','SST',true,false,'transition',3),('P4','subject','SCI',true,false,'transition',4),
 ('P4','subject','CRE',true,false,'religious',5),('P4','subject','IRE',true,false,'religious',5),('P4','subject','CAPE',true,false,'transition',6),
 ('P4','subject','LOCAL_LANG',true,false,'transition',7),
 ('P5','subject','ENG',true,false,'upper_primary',1),('P5','subject','MATH',true,false,'upper_primary',2),
 ('P5','subject','SCI',true,false,'upper_primary',3),('P5','subject','SST',true,false,'upper_primary',4),
 ('P5','subject','CRE',true,false,'religious',5),('P5','subject','IRE',true,false,'religious',5),('P5','subject','LOCAL_LANG',true,false,'upper_primary',6),('P5','subject','CAPE',true,false,'upper_primary',7),
 ('P6','subject','ENG',true,false,'upper_primary',1),('P6','subject','MATH',true,false,'upper_primary',2),
 ('P6','subject','SCI',true,false,'upper_primary',3),('P6','subject','SST',true,false,'upper_primary',4),
 ('P6','subject','CRE',true,false,'religious',5),('P6','subject','IRE',true,false,'religious',5),('P6','subject','LOCAL_LANG',true,false,'upper_primary',6),('P6','subject','CAPE',true,false,'upper_primary',7),
 ('P7','subject','ENG',true,true,'ple',1),('P7','subject','MATH',true,true,'ple',2),
 ('P7','subject','SCI',true,true,'ple',3),('P7','subject','SST',true,true,'ple',4),('P7','subject','CRE',true,true,'religious',5),('P7','subject','IRE',true,true,'religious',5),
 ('P7','subject','LOCAL_LANG',false,false,'ple_support',6),('P7','subject','CAPE',false,false,'ple_support',7)
) v(level_code,item_type,item_code,compulsory,examined,grp,ord)
left join a on a.code=v.item_code and v.item_type='learning_area'
left join s on s.code=v.item_code and v.item_type='subject'
where (v.item_type='learning_area' and a.id is not null) or (v.item_type='subject' and s.id is not null)
on conflict do nothing;

-- CAPE's three learning areas are separately assessable in upper primary.
with f as (select id from public.curriculum_frameworks where code='ug-primary'),
a as (select id,code from public.curriculum_learning_areas where framework_id=(select id from f))
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'learning_area',a.id,true,false,'cape_learning_area',v.ord
from f cross join (values
 ('P4','CAPE_MDD',1),('P4','CAPE_PE',2),('P4','CAPE_ART_TECH',3),
 ('P5','CAPE_MDD',1),('P5','CAPE_PE',2),('P5','CAPE_ART_TECH',3),
 ('P6','CAPE_MDD',1),('P6','CAPE_PE',2),('P6','CAPE_ART_TECH',3),
 ('P7','CAPE_MDD',1),('P7','CAPE_PE',2),('P7','CAPE_ART_TECH',3)
) v(level_code,code,ord) join a on a.code=v.code
on conflict do nothing;

-- Nursery levels use the same developmental framework, not subjects or formal exams.
with f as (select id from public.curriculum_frameworks where code='ug-ecce')
insert into public.curriculum_level_items(framework_id,level_code,item_type,learning_area_id,is_compulsory,is_examined,ordinal)
select f.id,l.code,'learning_area',a.id,true,false,a.ordinal
from f cross join public.levels l
join public.curriculum_learning_areas a on a.framework_id=f.id
where l.cycle_code='nursery'
on conflict do nothing;

-- O-Level curriculum varies by phase: S1-S2 compulsory core differs from S3-S4.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,v.compulsory,true,v.grp,v.ord
from f cross join (values
 ('S1','ENG',true,'core',1),('S1','MATH',true,'core',2),('S1','HIST',true,'core',3),('S1','GEO',true,'core',4),('S1','PHY',true,'core',5),('S1','BIO',true,'core',6),('S1','CHEM',true,'core',7),('S1','PE',true,'core',8),('S1','CRE',true,'religious',9),('S1','ENT',true,'core',10),('S1','KIS',true,'core',11),
 ('S2','ENG',true,'core',1),('S2','MATH',true,'core',2),('S2','HIST',true,'core',3),('S2','GEO',true,'core',4),('S2','PHY',true,'core',5),('S2','BIO',true,'core',6),('S2','CHEM',true,'core',7),('S2','PE',true,'core',8),('S2','CRE',true,'religious',9),('S2','ENT',true,'core',10),('S2','KIS',true,'core',11),
 ('S3','ENG',true,'core',1),('S3','MATH',true,'core',2),('S3','HIST',true,'core',3),('S3','GEO',true,'core',4),('S3','PHY',true,'core',5),('S3','BIO',true,'core',6),('S3','CHEM',true,'core',7),
 ('S4','ENG',true,'core',1),('S4','MATH',true,'core',2),('S4','HIST',true,'core',3),('S4','GEO',true,'core',4),('S4','PHY',true,'core',5),('S4','BIO',true,'core',6),('S4','CHEM',true,'core',7)
) v(level_code,code,compulsory,grp,ord) join s on s.code=v.code
on conflict do nothing;

-- Secondary religious education is a choice between CRE and IRE, never both as compulsory papers.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,false,true,'religious',12
from f cross join (values ('S1','IRE'),('S2','IRE'),('S3','CRE'),('S3','IRE'),('S4','CRE'),('S4','IRE')) v(level_code,code)
join s on s.code=v.code on conflict do nothing;

-- General Paper is a compulsory A-Level subsidiary; Subsidiary Mathematics and ICT remain options.
with f as (select id from public.curriculum_frameworks where code='ug-secondary'),
s as (select id,code from public.curriculum_subjects)
insert into public.curriculum_level_items(framework_id,level_code,item_type,subject_id,is_compulsory,is_examined,group_code,ordinal)
select f.id,v.level_code,'subject',s.id,v.compulsory,true,v.grp,v.ord
from f cross join (values ('S5','GP',true,'subsidiary',50),('S6','GP',true,'subsidiary',50),
 ('S5','SUBMATH',false,'subsidiary',51),('S5','SUBICT',false,'subsidiary',52),
 ('S6','SUBMATH',false,'subsidiary',51),('S6','SUBICT',false,'subsidiary',52)) v(level_code,code,compulsory,grp,ord)
join s on s.code=v.code on conflict do nothing;

-- Subject catalogue available for school selection. The catalogue is centrally controlled;
-- schools choose their own offerings. CRE and IRE are separate choices.
create or replace function public.configure_school_academics(p_school_id uuid,p_cycles text[],p_subject_codes text[] default '{}')
returns jsonb language plpgsql security definer set search_path=''
as $$
declare actor uuid := (select auth.uid()); c text; lv record; made integer:=0; cycle_count integer:=0;
begin
 if actor is null or not (
   public.has_school_role(p_school_id,array['owner','admin']::public.member_role[])
   or exists(select 1 from public.platform_admins pa where pa.user_id=actor and pa.active=true)
 ) then raise exception 'Not authorised to configure this school''s academics' using errcode='42501'; end if;
 if coalesce(cardinality(p_cycles),0)=0 then raise exception 'Select at least one education section' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_cycles) as requested_cycles(cycle_code) where requested_cycles.cycle_code not in ('nursery','primary','o_level','a_level')) then raise exception 'Unsupported education cycle' using errcode='22023'; end if;
 foreach c in array p_cycles loop
  cycle_count:=cycle_count+1;
  insert into public.school_levels(school_id,level_code)
   select p_school_id,l.code from public.levels l where l.cycle_code=c
  on conflict do nothing;
  for lv in select code,name from public.levels where cycle_code=c order by ordinal loop
   insert into public.classes(school_id,level_code,name) values(p_school_id,lv.code,lv.name)
   on conflict(school_id,level_code,name) do nothing;
   if found then made:=made+1; end if;
  end loop;
 end loop;
 -- Select current curriculum frameworks for the requested cycles.
 insert into public.school_curriculum_frameworks(school_id,framework_id)
 select p_school_id,f.id from public.curriculum_frameworks f
 where (f.code='ug-ecce' and 'nursery'=any(p_cycles))
    or (f.code='ug-primary' and 'primary'=any(p_cycles))
    or (f.code='ug-secondary' and ('o_level'=any(p_cycles) or 'a_level'=any(p_cycles)))
 on conflict do nothing;
 -- Turn off previously selected optional subjects when a school changes its offering list.
 update public.school_subject_offerings so set enabled=false
 where so.school_id=p_school_id and so.cycle_code=any(p_cycles)
   and not (so.cycle_code='o_level' and exists(select 1 from public.curriculum_subjects core where core.id=so.subject_id and core.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')))
   and not exists(select 1 from public.curriculum_subjects chosen where chosen.id=so.subject_id and chosen.code=any(p_subject_codes));
 -- The lower-secondary core is provisioned centrally; CRE or IRE is a school choice.
 if 'o_level'=any(p_cycles) then
  if ('CRE'=any(p_subject_codes)) = ('IRE'=any(p_subject_codes)) then
   raise exception 'For O-Level, select either CRE or IRE as the religious education option' using errcode='22023';
  end if;
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,'o_level',true
  from public.curriculum_subjects s
  where s.code in ('ENG','MATH','HIST','GEO','PHY','BIO','CHEM','PE','ENT','KIS')
     or (s.code=any(p_subject_codes) and exists(
       select 1 from public.curriculum_level_items cli join public.levels l on l.code=cli.level_code
       where cli.subject_id=s.id and l.cycle_code='o_level'
     ))
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
 end if;
 if 'a_level'=any(p_cycles) then
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,'a_level',true from public.curriculum_subjects s where s.code='GP'
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
 end if;
 -- Save only valid central catalogue entries. Subjects are school offerings, not school-created records.
 if coalesce(cardinality(p_subject_codes),0)>0 then
  insert into public.school_subject_offerings(school_id,subject_id,cycle_code,enabled)
  select p_school_id,s.id,selected_cycles.cycle_code,true
  from unnest(p_subject_codes) as requested(code)
  join public.curriculum_subjects s on s.code=requested.code
  cross join unnest(p_cycles) as selected_cycles(cycle_code)
  where selected_cycles.cycle_code in ('o_level','a_level')
    and exists(
      select 1 from public.curriculum_level_items cli
      join public.levels l on l.code=cli.level_code
      where cli.subject_id=s.id and l.cycle_code=selected_cycles.cycle_code
    )
  on conflict(school_id,subject_id,cycle_code) do update set enabled=true;
