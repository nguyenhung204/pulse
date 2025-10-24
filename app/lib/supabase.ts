import { createClient } from '@supabase/supabase-js';
import { Database } from '../types/database';

// Replace with your Supabase project URL and anon key
const supabaseUrl = 'https://klqasgfovahjlvdazusy.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtscWFzZ2ZvdmFoamx2ZGF6dXN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0MzMwMzYsImV4cCI6MjA2OTAwOTAzNn0.4zBRvAFRTQvZhzOXPt1YPJgE43Ms2vxHXeoq_VpIiP4';

export const supabase = createClient<Database>(supabaseUrl, supabaseKey);

// Storage bucket name for moments
export const MOMENTS_BUCKET = 'moments';