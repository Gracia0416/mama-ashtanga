alter table public.class_sessions
  drop constraint class_sessions_status_check,
  add constraint class_sessions_status_check
    check (status in ('scheduled', 'booking_closed', 'cancelled', 'completed'));

-- Availability and booking creation already require a scheduled session.
-- A closed session keeps its existing reservations and management links.
with weekly_slots (weekday, starts_at, ends_at) as (
  values (2, time '10:30', time '11:30'), (4, time '19:00', time '20:00')
), local_dates as (
  select generate_series(0, 83) + (now() at time zone 'Asia/Kuala_Lumpur')::date as day
), closed_sessions as (
  update public.class_sessions s
  set status = 'booking_closed'
  from public.class_types c
  where c.id = s.class_type_id
    and c.slug in ('group', 'private')
    and s.status = 'scheduled'
    and s.starts_at > now()
    and not (
      c.slug = 'group' and exists (
        select 1 from weekly_slots slot
        where slot.weekday = extract(isodow from s.starts_at at time zone 'Asia/Kuala_Lumpur')
          and slot.starts_at = (s.starts_at at time zone 'Asia/Kuala_Lumpur')::time
          and s.ends_at = s.starts_at + (slot.ends_at - slot.starts_at)
      )
    )
)
insert into public.class_sessions (class_type_id, starts_at, ends_at, capacity, location)
select
  c.id,
  (d.day + slot.starts_at) at time zone 'Asia/Kuala_Lumpur',
  (d.day + slot.ends_at) at time zone 'Asia/Kuala_Lumpur',
  c.default_capacity,
  'Casa Idaman, USJ 5'
from local_dates d
join weekly_slots slot on slot.weekday = extract(isodow from d.day)
join public.class_types c on c.slug = 'group'
where (d.day + slot.starts_at) at time zone 'Asia/Kuala_Lumpur' > now()
on conflict (class_type_id, starts_at) do nothing;
