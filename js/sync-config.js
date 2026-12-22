/* Vins Finance - configurazione sincronizzazione cloud (Supabase)
 * Generata automaticamente dai dati forniti.
 */
window.VF_SYNC_CONFIG = {
  url: 'https://tnlknllnwtfsfjrzfeiq.supabase.co',
  anonKey: 'sb_publishable_v5Xty_MmbEW-wP9sKXsTdQ_JpJAwW44'
};

/* SCHEMA_SQL - incolla questo codice nell'editor SQL di Supabase e premi Run:
create table app_state (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null unique,
  data jsonb not null,
  updated_at timestamptz default now()
);

alter table app_state enable row level security;

create policy "Users can manage their own state"
  on app_state for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
*/

