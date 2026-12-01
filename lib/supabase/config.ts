export { supabaseConfigured, supabaseKey, supabaseUrl } from './public-config';
export const supabaseServiceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
