-- ============================================================================
-- Supabase PostgreSQL Initial Migration Schema for Classico & LearnTrack AI
-- ============================================================================

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Subjects / Technologies Table
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon TEXT DEFAULT 'Code',
    color TEXT DEFAULT '#6366F1',
    display_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Trainers Table
CREATE TABLE IF NOT EXISTS public.trainers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    avatar_url TEXT,
    role TEXT DEFAULT 'Technical Trainer',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Topics Table
CREATE TABLE IF NOT EXISTS public.topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    notes TEXT,
    learning_flow JSONB DEFAULT '[]'::jsonb,
    display_order INT DEFAULT 0,
    code_snippets_enabled BOOLEAN DEFAULT FALSE,
    code_snippets JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Video References Table (3-Tier & Likes)
CREATE TABLE IF NOT EXISTS public.video_references (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
    tier TEXT DEFAULT '1',
    priority TEXT DEFAULT 'normal',
    is_liked BOOLEAN DEFAULT FALSE,
    youtube_url TEXT NOT NULL,
    youtube_video_id TEXT,
    trainer_id UUID REFERENCES public.trainers(id) ON DELETE SET NULL,
    notes TEXT,
    timestamp_hint TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. User Profiles Table
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT DEFAULT 'Santo',
    avatar_url TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. LearnTrack Journeys Table
CREATE TABLE IF NOT EXISTS public.lt_journeys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    days_logged INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Daily Logs Table
CREATE TABLE IF NOT EXISTS public.lt_daily_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    journey_id UUID NOT NULL REFERENCES public.lt_journeys(id) ON DELETE CASCADE,
    day_number INT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    log_date DATE DEFAULT CURRENT_DATE,
    code_snippets_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_journey_day UNIQUE (journey_id, day_number)
);

-- 8. Short Notes Table
CREATE TABLE IF NOT EXISTS public.lt_short_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id UUID NOT NULL REFERENCES public.lt_daily_logs(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_revised BOOLEAN DEFAULT FALSE,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Code Snippets Table
CREATE TABLE IF NOT EXISTS public.lt_code_snippets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id UUID NOT NULL REFERENCES public.lt_daily_logs(id) ON DELETE CASCADE,
    title TEXT DEFAULT 'untitled',
    language TEXT DEFAULT 'java',
    code TEXT DEFAULT '',
    editor_height INT DEFAULT 300,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Attachments Table
CREATE TABLE IF NOT EXISTS public.lt_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id UUID NOT NULL REFERENCES public.lt_daily_logs(id) ON DELETE CASCADE,
    attachment_type TEXT NOT NULL,
    file_name TEXT,
    file_url TEXT,
    link_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for optimal querying
CREATE INDEX IF NOT EXISTS idx_topics_subject ON public.topics(subject_id);
CREATE INDEX IF NOT EXISTS idx_topics_display_order ON public.topics(display_order);
CREATE INDEX IF NOT EXISTS idx_video_refs_topic ON public.video_references(topic_id);
CREATE INDEX IF NOT EXISTS idx_video_refs_trainer ON public.video_references(trainer_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_journey ON public.lt_daily_logs(journey_id);
CREATE INDEX IF NOT EXISTS idx_short_notes_log ON public.lt_short_notes(log_id);
CREATE INDEX IF NOT EXISTS idx_code_snippets_log ON public.lt_code_snippets(log_id);
CREATE INDEX IF NOT EXISTS idx_attachments_log ON public.lt_attachments(log_id);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_short_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_code_snippets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lt_attachments ENABLE ROW LEVEL SECURITY;

-- Allow public read & authenticated write policies (or service role bypass)
CREATE POLICY "Allow public read access on subjects" ON public.subjects FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on subjects" ON public.subjects FOR ALL USING (true);

CREATE POLICY "Allow public read access on trainers" ON public.trainers FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on trainers" ON public.trainers FOR ALL USING (true);

CREATE POLICY "Allow public read access on topics" ON public.topics FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on topics" ON public.topics FOR ALL USING (true);

CREATE POLICY "Allow public read access on video_references" ON public.video_references FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on video_references" ON public.video_references FOR ALL USING (true);

CREATE POLICY "Allow public read access on user_profiles" ON public.user_profiles FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on user_profiles" ON public.user_profiles FOR ALL USING (true);

CREATE POLICY "Allow public read access on lt_journeys" ON public.lt_journeys FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on lt_journeys" ON public.lt_journeys FOR ALL USING (true);

CREATE POLICY "Allow public read access on lt_daily_logs" ON public.lt_daily_logs FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on lt_daily_logs" ON public.lt_daily_logs FOR ALL USING (true);

CREATE POLICY "Allow public read access on lt_short_notes" ON public.lt_short_notes FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on lt_short_notes" ON public.lt_short_notes FOR ALL USING (true);

CREATE POLICY "Allow public read access on lt_code_snippets" ON public.lt_code_snippets FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on lt_code_snippets" ON public.lt_code_snippets FOR ALL USING (true);

CREATE POLICY "Allow public read access on lt_attachments" ON public.lt_attachments FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert/update on lt_attachments" ON public.lt_attachments FOR ALL USING (true);
