import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy-supabase-project.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || 'dummy-service-role-key-for-build-time-checks',
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
