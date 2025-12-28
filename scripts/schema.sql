-- Create venues table
CREATE TABLE IF NOT EXISTS venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sport TEXT NOT NULL,
  location TEXT NOT NULL,
  distance TEXT,
  price NUMERIC NOT NULL,
  rating NUMERIC DEFAULT 0,
  phone TEXT,
  image TEXT,
  images TEXT[],
  amenities TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create venue_slots table
CREATE TABLE IF NOT EXISTS venue_slots (
  id TEXT PRIMARY KEY,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_venues_rating ON venues(rating DESC);
CREATE INDEX IF NOT EXISTS idx_venues_owner ON venues(owner_id);
CREATE INDEX IF NOT EXISTS idx_venue_slots_venue_date ON venue_slots(venue_id, date);

-- Enable Row Level Security (RLS)
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE venue_slots ENABLE ROW LEVEL SECURITY;

-- Create policies to allow public read access
CREATE POLICY "Allow public read access to venues" ON venues
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access to venue_slots" ON venue_slots
  FOR SELECT USING (true);

-- Allow authenticated users to insert/update their own venues
CREATE POLICY "Allow users to insert their own venues" ON venues
  FOR INSERT WITH CHECK (auth.uid()::text = owner_id);

CREATE POLICY "Allow users to update their own venues" ON venues
  FOR UPDATE USING (auth.uid()::text = owner_id);

-- Allow venue owners to manage their venue slots
CREATE POLICY "Allow venue owners to manage slots" ON venue_slots
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM venues
      WHERE venues.id = venue_slots.venue_id
      AND venues.owner_id = auth.uid()::text
    )
  );
