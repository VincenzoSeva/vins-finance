/* Vins Finance - configurazione sincronizzazione cloud (Supabase)
 *
 * COPIA QUESTO FILE in sync-config.js e inserisci i tuoi dati:
 * 1. Vai su https://supabase.com, crea un progetto gratuito
 * 2. Vai in Settings > API e copia "Project URL" e "anon public key"
 * 3. Incollali qui sotto tra le virgolette
 * 4. Esegui lo schema SQL nel pannello SQL di Supabase (vedi SCHEMA_SQL sotto)
 */
window.VF_SYNC_CONFIG = {
  url: '',       // es: 'https://abcdefghijklmnop.supabase.co'
  anonKey: ''    // es: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....'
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

