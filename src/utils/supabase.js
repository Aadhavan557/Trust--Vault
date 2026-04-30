import { createClient } from '@supabase/supabase-js';

// Replace these with your actual Supabase project details from the dashboard:
// Settings -> API
const SUPABASE_URL = 'https://sytvzrysjhlexrwrwaca.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN5dHZ6cnlzamhsZXhyd3J3YWNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0ODI3MzEsImV4cCI6MjA5MzA1ODczMX0.WlJ75W-PTCcxpWwzcbIZEA4dBvZ4KDRgV14n2ZroZOI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Utility to save verification results to the 'verifications' table
 */
export async function saveToSupabase(tableName, data) {
  if (!supabase) {
    console.warn('Supabase not initialized. Using local storage only.');
    return { id: 'local_' + Math.random().toString(36).substr(2, 9) };
  }

  try {
    const { data: result, error } = await supabase
      .from(tableName)
      .insert([data])
      .select();

    if (error) throw error;
    return (result && result.length > 0) ? result[0] : { id: 'fallback_' + Date.now() };
  } catch (error) {
    console.error('Supabase Error:', error);
    return { id: 'error_' + Date.now() };
  }
}
