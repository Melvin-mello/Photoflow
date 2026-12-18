-- Phase 1: profiles, folders, projects, versions, assets, templates, brand kits

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  avatar_url text,
  plan text not null default 'free' check (plan in ('free','pro','team')),
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  credits integer not null default 10,
  referral_code text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  onboarding jsonb not null default '{"goals":[],"platforms":[],"styles":[],"completed":false}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter table public.profiles enable row level security;
create policy "profiles read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (name, avatar_url, onboarding) on public.profiles to authenticated;

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);
alter table public.folders enable row level security;
create policy "folders own" on public.folders
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  folder_id uuid references public.folders(id) on delete set null,
  kind text not null default 'image' check (kind in ('image','collage','video')),
  doc jsonb not null,
  thumbnail text,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  trashed_at timestamptz
);
create index projects_owner_idx on public.projects (owner_id, updated_at desc);
create trigger projects_touch before update on public.projects
  for each row execute function public.touch_updated_at();
alter table public.projects enable row level security;
create policy "projects own" on public.projects
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  label text not null default '',
  doc jsonb not null,
  created_at timestamptz not null default now()
);
create index project_versions_project_idx on public.project_versions (project_id, created_at desc);
alter table public.project_versions enable row level security;
create policy "versions via own project" on public.project_versions
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  mime text not null,
  size bigint not null,
  tags text[] not null default '{}',
  storage_key text not null,
  width integer,
  height integer,
  created_at timestamptz not null default now()
);
create index assets_owner_idx on public.assets (owner_id, created_at desc);
alter table public.assets enable row level security;
create policy "assets own" on public.assets
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assets', 'assets', false, 26214400,
  array['image/png','image/jpeg','image/webp','image/gif','video/mp4','audio/mpeg'])
on conflict (id) do nothing;

create policy "assets files read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets files insert own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "assets files delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = auth.uid()::text);

create table public.templates (
  slug text primary key,
  name text not null,
  category text not null,
  tags text[] not null default '{}',
  platform text not null default '',
  width integer not null,
  height integer not null,
  palette text[] not null default '{}',
  premium boolean not null default false,
  popularity integer not null default 0,
  doc jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.templates enable row level security;
create policy "templates read all" on public.templates
  for select to anon, authenticated using (true);
create policy "templates admin insert" on public.templates
  for insert to authenticated with check (public.is_admin());
create policy "templates admin update" on public.templates
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "templates admin delete" on public.templates
  for delete to authenticated using (public.is_admin());

create table public.saved_templates (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  slug text not null references public.templates(slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);
alter table public.saved_templates enable row level security;
create policy "saved templates own" on public.saved_templates
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.brand_kits (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create trigger brand_kits_touch before update on public.brand_kits
  for each row execute function public.touch_updated_at();
alter table public.brand_kits enable row level security;
create policy "brand kits own" on public.brand_kits
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
