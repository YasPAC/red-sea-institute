-- Speakers who are not on the staff list can have their own photo.
alter table public.event_speakers add column if not exists photo_url text;
