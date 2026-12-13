
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

/* check for any missing supabase data */
if (!supabaseUrl || !secretKey || !publishableKey) {
    throw new Error('Missing Supabase environment variables');
}

const authOptions = {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
};

/* priviledged client, purpose is to verify user identity */
export const supabaseAdmin = createClient(
    supabaseUrl,
    secretKey,
    { auth: authOptions }
);

/* client for retrieving public product listings */
export const supabasePublic = createClient(
    supabaseUrl,
    publishableKey,
    { auth: authOptions }
);

/* new client is made for each authenticated request */
export function createUserClient(token) {
    return createClient(
        supabaseUrl,
        publishableKey,
        {
            auth: authOptions,
            global: {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        }
    );
}
