
-- SL Scripts V2
-- Initial database schema
-- Development project only

create extension if not exists pgcrypto;

-- 1. User profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Projects
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  slug text,
  description text not null default '',
  category text not null default 'other',
  visibility text not null default 'private'
    check (visibility in ('private', 'unlisted', 'public')),
  thumbnail_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_owner_id_idx
  on public.projects(owner_id);

create index projects_visibility_idx
  on public.projects(visibility);

-- 3. Project files and folders
create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  parent_id uuid references public.project_files(id) on delete cascade,
  name text not null,
  path text not null,
  file_type text not null default 'file'
    check (file_type in ('file', 'folder')),
  content text,
  storage_path text,
  entry_point boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, path),
  check (
    (file_type = 'folder' and content is null and storage_path is null)
    or
    (file_type = 'file')
  )
);

create index project_files_project_id_idx
  on public.project_files(project_id);

-- 4. Project likes
create table public.project_likes (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- 5. Project bookmarks
create table public.project_bookmarks (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.project_likes enable row level security;
alter table public.project_bookmarks enable row level security;

-- Profiles policies
create policy "Profiles are publicly readable"
on public.profiles for select
using (true);

create policy "Users can create their own profile"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Projects policies
create policy "Public projects are readable"
on public.projects for select
using (visibility = 'public' or owner_id = auth.uid());

create policy "Users can create their own projects"
on public.projects for insert
to authenticated
with check (owner_id = auth.uid());

create policy "Owners can update their projects"
on public.projects for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy "Owners can delete their projects"
on public.projects for delete
to authenticated
using (owner_id = auth.uid());

-- Project files policies
create policy "Files follow project visibility"
on public.project_files for select
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and (p.visibility = 'public' or p.owner_id = auth.uid())
  )
);

create policy "Owners can add project files"
on public.project_files for insert
to authenticated
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

create policy "Owners can update project files"
on public.project_files for update
to authenticated
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

create policy "Owners can delete project files"
on public.project_files for delete
to authenticated
using (
  exists (
    select 1
    from public.projects p
    where p.id = project_id
      and p.owner_id = auth.uid()
  )
);

-- Likes policies
create policy "Likes are publicly readable"
on public.project_likes for select
using (true);

create policy "Users can like as themselves"
on public.project_likes for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users can remove their own likes"
on public.project_likes for delete
to authenticated
using (user_id = auth.uid());

-- Bookmarks policies
create policy "Users can view their bookmarks"
on public.project_bookmarks for select
to authenticated
using (user_id = auth.uid());

create policy "Users can create their bookmarks"
on public.project_bookmarks for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users can delete their bookmarks"
on public.project_bookmarks for delete
to authenticated
using (user_id = auth.uid());

-- Create profile automatically after signup
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    null,
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

