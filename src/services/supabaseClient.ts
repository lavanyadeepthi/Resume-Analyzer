import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_PROJECT_URL || 'https://jggytbengpouakpfeqik.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_VfR8QkeHXJx39BEVYAFJmg_sVoy7tjt';

// Client with anon key for client-side operations
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default supabase;
