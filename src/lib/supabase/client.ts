import { createBrowserClient } from '@supabase/ssr';
import { createMockClient } from './mock-client';

export function isMockMode() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return !url || url.includes("dummy-supabase-project") || url.includes("your-project-id");
}

export function createClient() {
  if (isMockMode()) {
    return createMockClient();
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
