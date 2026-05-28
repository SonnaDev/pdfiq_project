-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles Table (Linked to Supabase Auth Users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  avatar_url text,
  stripe_customer_id text,
  subscription_status text default 'free', -- 'free', 'active', 'canceled', 'past_due'
  subscription_price_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Documents Table
create table if not exists public.documents (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  file_name text not null,
  file_url text not null,
  storage_path text not null,
  file_size integer not null,
  extracted_text text,
  document_type text, -- 'invoice', 'contract', 'research', 'resume', 'general'
  status text default 'processing' not null, -- 'processing', 'completed', 'failed'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Structured Analysis Results Table
create table if not exists public.analysis_results (
  id uuid default uuid_generate_v4() primary key,
  document_id uuid references public.documents(id) on delete cascade not null,
  summary text,
  tables_json jsonb,        -- structured tables
  csv_data text,            -- exportable CSV representation
  json_data jsonb,          -- custom structured data
  insights text[],          -- key insights bullet points
  risks text[],             -- risk assessments
  action_items text[],      -- action items
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Chat Messages Table (for document-specific Q&A context)
create table if not exists public.chat_messages (
  id uuid default uuid_generate_v4() primary key,
  document_id uuid references public.documents(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text check (role in ('user', 'assistant')) not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Referrals Table (Referral tracking system)
create table if not exists public.referrals (
  id uuid default uuid_generate_v4() primary key,
  referrer_id uuid references public.profiles(id) on delete cascade not null,
  referee_email text not null unique,
  status text default 'pending' check (status in ('pending', 'signed_up', 'rewarded')) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.analysis_results enable row level security;
alter table public.chat_messages enable row level security;
alter table public.referrals enable row level security;

-- Profiles Policies
create policy "Allow public read access to profiles" on public.profiles
  for select using (true);

create policy "Allow users to update their own profile" on public.profiles
  for update using (auth.uid() = id);

-- Documents Policies
create policy "Users can view their own documents" on public.documents
  for select using (auth.uid() = user_id);

create policy "Users can insert their own documents" on public.documents
  for insert with check (auth.uid() = user_id);

create policy "Users can delete their own documents" on public.documents
  for delete using (auth.uid() = user_id);

-- Analysis Results Policies
create policy "Users can view analysis results for their documents" on public.analysis_results
  for select using (
    exists (
      select 1 from public.documents
      where public.documents.id = public.analysis_results.document_id
      and public.documents.user_id = auth.uid()
    )
  );

create policy "Users can insert analysis results for their documents" on public.analysis_results
  for insert with check (
    exists (
      select 1 from public.documents
      where public.documents.id = public.analysis_results.document_id
      and public.documents.user_id = auth.uid()
    )
  );

-- Chat Messages Policies
create policy "Users can view their chat messages" on public.chat_messages
  for select using (auth.uid() = user_id);

create policy "Users can insert their chat messages" on public.chat_messages
  for insert with check (auth.uid() = user_id);

-- Referrals Policies
create policy "Users can view referrals they made" on public.referrals
  for select using (auth.uid() = referrer_id);

create policy "Users can insert referrals" on public.referrals
  for insert with check (auth.uid() = referrer_id);
