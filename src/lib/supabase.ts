
import { createClient } from '@supabase/supabase-js';

// Environment variables should be in .env.local
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://needs-configuration.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'needs-configuration';

/**
 * Supabase Client
 * Handles connection to the authoritative backend.
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
