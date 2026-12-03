import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isShowcase } from './showcase';
import { createShowcaseClient } from './showcaseClient';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!isShowcase && (!supabaseUrl || !supabaseAnonKey)) {
    throw new Error('Faltan las variables de entorno de Supabase');
}

// This adapter implements only the UI operations tested in the product showcase.
// Production never substitutes authorization or its transport with this adapter.
export const supabase: SupabaseClient = isShowcase
    ? createShowcaseClient() as unknown as SupabaseClient
    : createClient(supabaseUrl, supabaseAnonKey);
