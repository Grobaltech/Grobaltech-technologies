-- Uganda school hierarchy: 3 sections, 4 cycles and 16 levels.
insert into public.sections (code, name, ordinal) values
  ('nursery','Nursery',1), ('primary','Primary',2), ('secondary','Secondary',3)
on conflict (code) do update set name = excluded.name, ordinal = excluded.ordinal;

insert into public.cycles (code, name, section_code, ordinal, completion_kind) values
  ('nursery','Nursery','nursery',1,'graduation_certificate'),
  ('primary','Primary','primary',2,'ple'),
  ('o_level','O-Level','secondary',3,'uce'),
  ('a_level','A-Level','secondary',4,'uace')
on conflict (code) do update set
  name = excluded.name, section_code = excluded.section_code,
  ordinal = excluded.ordinal, completion_kind = excluded.completion_kind;

insert into public.levels (code, name, cycle_code, ordinal) values
  ('BABY','Baby class','nursery',1), ('MIDDLE','Middle class','nursery',2), ('TOP','Top class','nursery',3),
  ('P1','Primary 1','primary',4), ('P2','Primary 2','primary',5), ('P3','Primary 3','primary',6),
  ('P4','Primary 4','primary',7), ('P5','Primary 5','primary',8), ('P6','Primary 6','primary',9),
  ('P7','Primary 7','primary',10),
  ('S1','Senior 1','o_level',11), ('S2','Senior 2','o_level',12), ('S3','Senior 3','o_level',13),
  ('S4','Senior 4','o_level',14), ('S5','Senior 5','a_level',15), ('S6','Senior 6','a_level',16)
on conflict (code) do update set
  name = excluded.name, cycle_code = excluded.cycle_code, ordinal = excluded.ordinal;

update public.levels l
set next_level_code = (
      select n.code from public.levels n where n.ordinal = l.ordinal + 1
    ),
    is_cycle_final = (
      l.ordinal = (select max(x.ordinal) from public.levels x where x.cycle_code = l.cycle_code)
    );
