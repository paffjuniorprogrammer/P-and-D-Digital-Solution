// Initialize Supabase Client for Live Data Connection
const supabaseUrl = 'https://qizmvaqpgwrxwpzrhrmm.supabase.co';
const supabaseKey = 'sb_publishable_JmcTBT912FeSyjQDk9UsrQ_BRVOPRT1';

if (window.supabase && typeof window.supabase.createClient === 'function') {
  const client = window.supabase.createClient(supabaseUrl, supabaseKey);
  window.db = client;
  window.supabaseClient = client;
  window.supabase = client;
}
