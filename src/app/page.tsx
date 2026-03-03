import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

export default async function RootPage() {
  // For now, redirect to login
  // When Supabase auth is configured, this will check session
  // and redirect to /dashboard if authenticated
  redirect('/login');
}
