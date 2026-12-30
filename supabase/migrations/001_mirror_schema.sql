-- 거울치료 스키마. 서버(service_role)만 읽고 쓴다.
create extension if not exists pgcrypto;

create table if not exists public.mirror_rooms (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique check (char_length(short_code) between 6 and 12),
  owner_token_hash text not null,
  nickname text not null check (char_length(nickname) between 1 and 12),
  mode text not null default 'x' check (mode in ('x', 'insta', 'kakao', 'couple')),
  pursuit_id text not null,
  self_scores jsonb not null,
  unlock_threshold integer not null default 3 check (unlock_threshold between 1 and 10),
  created_at timestamptz not null default now()
);

create table if not exists public.mirror_responses (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.mirror_rooms(id) on delete cascade,
  voter_hash text not null,
  scores jsonb not null,
  reality_id text not null,
  testimony_ids text[] not null default '{}',
  note text check (note is null or char_length(note) <= 30),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (room_id, voter_hash)
);

create index if not exists idx_mirror_rooms_short_code on public.mirror_rooms (short_code);
create index if not exists idx_mirror_responses_room_created on public.mirror_responses (room_id, created_at desc);

-- RLS 전면 잠금: 정책을 하나도 만들지 않으므로 anon / authenticated 는 아무 행도 볼 수 없다.
alter table public.mirror_rooms enable row level security;
alter table public.mirror_responses enable row level security;

-- 표 권한 자체도 거둔다. 나중에 정책이 실수로 추가돼도 브라우저에서는 닿지 않는다.
revoke all on public.mirror_rooms, public.mirror_responses from anon, authenticated;
grant select, insert, update, delete on public.mirror_rooms, public.mirror_responses to service_role;
