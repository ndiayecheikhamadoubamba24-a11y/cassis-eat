-- Cassis Eats / Délice Carcéral — schéma consolidé et sécurisé (remplace les anciens FIX_*.sql)
create extension if not exists "pgcrypto";

-- ===== Enums =====
create type user_role as enum ('utilisateur','admin','livreur','representant_prison','comptable');
create type regime_type as enum ('normal','diabetique','autre');
create type verification_statut as enum ('a_verifier','verifie','introuvable');
create type produit_categorie as enum ('repas','boisson','hygiene','vetement','papeterie','divers');
create type commande_type as enum ('standard','solidaire');
create type commande_statut as enum ('en_attente_paiement','payee','en_preparation','en_livraison','livree','annulee');
create type demande_statut as enum ('en_attente','financee','rejetee');
create type cagnotte_type as enum ('contribution','allocation','depense');
create type livraison_statut as enum ('en_attente','recuperee','a_valider','livree','echec');
create type mode_paiement as enum ('wave','orange_money','free_money','carte','cagnotte');

-- ===== Tables =====
create table public.prisons (
  id bigint generated always as identity primary key,
  nom text not null, ville text not null, adresse text, telephone text,
  latitude double precision not null, longitude double precision not null,
  heure_limite_commande time not null default '19:00', heure_livraison time not null default '20:00',
  actif boolean not null default true, created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'utilisateur',
  nom text not null default '', telephone text, telephone_verifie boolean not null default false,
  piece_identite_url text, avatar_url text, prison_id bigint references public.prisons(id),
  actif boolean not null default true, expo_push_token text, created_at timestamptz not null default now(),
  constraint representant_a_une_prison check (role <> 'representant_prison' or prison_id is not null)
);

create table public.detenus_base (
  id bigint generated always as identity primary key,
  prison_id bigint not null references public.prisons(id),
  nom text not null, numero_cellule text not null default '',
  regime_alimentaire regime_type not null default 'normal',
  statut_verification verification_statut not null default 'a_verifier',
  verifie_par uuid references public.profiles(id), verifie_le timestamptz,
  created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);

create table public.produits (
  id bigint generated always as identity primary key,
  type produit_categorie not null, nom text not null, description text,
  prix integer not null check (prix >= 0),
  regime_compatible regime_type[] not null default '{normal}',
  image_url text, actif boolean not null default true, created_at timestamptz not null default now()
);

create table public.commandes (
  id bigint generated always as identity primary key,
  reference text not null unique default ('CMD-' || upper(substr(encode(gen_random_bytes(5),'hex'),1,8))),
  utilisateur_id uuid references public.profiles(id),
  prison_id bigint not null references public.prisons(id),
  detenu_id bigint not null references public.detenus_base(id),
  livreur_id uuid references public.profiles(id),
  montant_total integer not null check (montant_total >= 0),
  type commande_type not null default 'standard',
  statut commande_statut not null default 'en_attente_paiement',
  mode_paiement mode_paiement not null,
  escrow_libere boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.commande_lignes (
  id bigint generated always as identity primary key,
  commande_id bigint not null references public.commandes(id) on delete cascade,
  produit_id bigint not null references public.produits(id),
  quantite integer not null check (quantite > 0),
  prix_unitaire integer not null check (prix_unitaire >= 0)
);

create table public.demandes_solidaires (
  id bigint generated always as identity primary key,
  detenu_id bigint not null references public.detenus_base(id),
  signale_par uuid references public.profiles(id),
  motif text not null, statut demande_statut not null default 'en_attente',
  created_at timestamptz not null default now()
);

create table public.cagnotte_mouvements (
  id bigint generated always as identity primary key,
  type cagnotte_type not null, montant integer not null check (montant > 0), description text,
  commande_id bigint references public.commandes(id),
  demande_solidaire_id bigint references public.demandes_solidaires(id),
  utilisateur_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.livraisons (
  id bigint generated always as identity primary key,
  commande_id bigint not null unique references public.commandes(id),
  livreur_id uuid not null references public.profiles(id),
  statut livraison_statut not null default 'en_attente',
  signature_url text, photo_url text,
  valide_par_prison_id uuid references public.profiles(id),
  geo_latitude double precision, geo_longitude double precision,
  note_qualite smallint check (note_qualite between 1 and 5), commentaire_qualite text,
  livree_at timestamptz, created_at timestamptz not null default now()
);

create table public.parrainages (
  id bigint generated always as identity primary key,
  parrain_id uuid not null references public.profiles(id),
  montant_mensuel integer not null check (montant_mensuel > 0),
  jour_prelevement smallint not null check (jour_prelevement between 1 and 28),
  statut text not null default 'actif' check (statut in ('actif','suspendu','annule')),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id bigint generated always as identity primary key,
  utilisateur_id uuid not null references public.profiles(id) on delete cascade,
  titre text not null, message text not null, lue boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  profile_id uuid references public.profiles(id),
  action text not null, cible_table text, cible_id text, details jsonb,
  created_at timestamptz not null default now()
);

-- ===== Fonctions d'aide (SECURITY DEFINER pour éviter la récursion RLS) =====
create or replace function public.current_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and actif
$$;

create or replace function public.current_prison_id() returns bigint
language sql stable security definer set search_path = public as $$
  select prison_id from public.profiles where id = auth.uid()
$$;

create or replace function public.check_livreur_has_commande(p_commande_id bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.commandes c where c.id = p_commande_id and c.livreur_id = auth.uid())
$$;

create or replace function public.check_regime_access(p_detenu_id bigint, p_prison_id bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select case public.current_role()
    when 'admin' then true
    when 'representant_prison' then public.current_prison_id() = p_prison_id
    when 'livreur' then exists (
      select 1 from public.commandes c
      where c.detenu_id = p_detenu_id and c.livreur_id = auth.uid()
        and c.statut in ('en_preparation','en_livraison'))
    else false end
$$;

-- Vue publique : masque le régime alimentaire (donnée de santé)
create or replace view public.detenus with (security_barrier = true) as
  select d.id, d.prison_id, d.nom, d.numero_cellule,
         case when public.check_regime_access(d.id, d.prison_id) then d.regime_alimentaire end as regime_alimentaire,
         d.statut_verification, d.verifie_par, d.verifie_le, d.created_at
  from public.detenus_base d;

-- Solde cagnotte
create or replace function public.cagnotte_solde() returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when type = 'contribution' then montant else -montant end), 0) from public.cagnotte_mouvements
$$;

-- Création automatique du profil
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nom, telephone) values (new.id, coalesce(new.raw_user_meta_data->>'nom',''), new.phone);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Empêche un utilisateur de changer lui-même son rôle / sa prison / son statut actif
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() is distinct from 'admin' and (
     new.role is distinct from old.role or new.prison_id is distinct from old.prison_id or new.actif is distinct from old.actif) then
    raise exception 'Modification non autorisée';
  end if;
  return new;
end $$;
create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile_fields();

-- Un client ne peut que passer sa commande de en_attente_paiement à annulee ; escrow réservé admin/comptable/représentant
create or replace function public.protect_commande_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare r user_role := public.current_role();
begin
  if r = 'utilisateur' and not (old.statut = 'en_attente_paiement' and new.statut = 'annulee'
       and new.escrow_libere = old.escrow_libere and new.montant_total = old.montant_total) then
    raise exception 'Transition non autorisée';
  end if;
  if new.escrow_libere and not old.escrow_libere and (r not in ('admin','comptable','representant_prison') or new.statut <> 'livree') then
    raise exception 'Libération du séquestre non autorisée';
  end if;
  return new;
end $$;
create trigger protect_commande before update on public.commandes for each row execute function public.protect_commande_update();

-- Anonymisation (rétention CDP / RGPD)
create or replace function public.anonymize_released_inmate(p_detenu_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() <> 'admin' then raise exception 'Réservé aux administrateurs'; end if;
  update public.detenus_base set nom = 'DÉTENU_LIBÉRÉ_ANONYME', numero_cellule = 'EX-CELLULE' where id = p_detenu_id;
end $$;

create or replace function public.anonymize_deleted_user_profile(p_user_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_role() <> 'admin' and auth.uid() <> p_user_id then raise exception 'Non autorisé'; end if;
  update public.profiles set nom = 'UTILISATEUR_SUPPRIMÉ_ANONYME', telephone = null, piece_identite_url = null,
    avatar_url = null, expo_push_token = null, actif = false where id = p_user_id;
end $$;

-- ===== RLS =====
alter table public.prisons enable row level security;
alter table public.profiles enable row level security;
alter table public.detenus_base enable row level security;
alter table public.produits enable row level security;
alter table public.commandes enable row level security;
alter table public.commande_lignes enable row level security;
alter table public.demandes_solidaires enable row level security;
alter table public.cagnotte_mouvements enable row level security;
alter table public.livraisons enable row level security;
alter table public.parrainages enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- prisons / produits : lecture publique, écriture admin
create policy prisons_read on public.prisons for select using (true);
create policy prisons_admin on public.prisons for all using (public.current_role() = 'admin') with check (public.current_role() = 'admin');
create policy produits_read on public.produits for select using (actif or public.current_role() = 'admin');
create policy produits_admin on public.produits for all using (public.current_role() = 'admin') with check (public.current_role() = 'admin');

-- profiles
create policy profiles_self on public.profiles for select using (id = auth.uid() or public.current_role() = 'admin');
create policy profiles_self_update on public.profiles for update using (id = auth.uid() or public.current_role() = 'admin');

-- detenus_base (accès direct réservé ; le public passe par la vue)
create policy detenus_read on public.detenus_base for select using (
  public.current_role() in ('admin','comptable','utilisateur')
  or (public.current_role() = 'representant_prison' and prison_id = public.current_prison_id())
  or (public.current_role() = 'livreur' and exists (select 1 from public.commandes c where c.detenu_id = detenus_base.id and c.livreur_id = auth.uid())));
create policy detenus_insert on public.detenus_base for insert with check (
  auth.uid() is not null and statut_verification = 'a_verifier');
create policy detenus_verify on public.detenus_base for update using (
  public.current_role() = 'admin' or (public.current_role() = 'representant_prison' and prison_id = public.current_prison_id()));
create policy detenus_delete on public.detenus_base for delete using (public.current_role() = 'admin');

-- commandes
create policy commandes_read on public.commandes for select using (
  utilisateur_id = auth.uid() or livreur_id = auth.uid()
  or public.current_role() in ('admin','comptable')
  or (public.current_role() = 'representant_prison' and prison_id = public.current_prison_id()));
create policy commandes_insert on public.commandes for insert with check (
  utilisateur_id = auth.uid() and statut = 'en_attente_paiement' and escrow_libere = false);
create policy commandes_update on public.commandes for update using (
  utilisateur_id = auth.uid() or livreur_id = auth.uid() or public.current_role() in ('admin','comptable')
  or (public.current_role() = 'representant_prison' and prison_id = public.current_prison_id()));
create policy commandes_delete on public.commandes for delete using (public.current_role() = 'admin');

create policy lignes_read on public.commande_lignes for select using (
  exists (select 1 from public.commandes c where c.id = commande_id));
create policy lignes_insert on public.commande_lignes for insert with check (
  exists (select 1 from public.commandes c where c.id = commande_id and c.utilisateur_id = auth.uid() and c.statut = 'en_attente_paiement'));

-- demandes solidaires
create policy demandes_read on public.demandes_solidaires for select using (
  signale_par = auth.uid() or public.current_role() in ('admin','comptable','livreur','representant_prison'));
create policy demandes_insert on public.demandes_solidaires for insert with check (
  signale_par = auth.uid() and statut = 'en_attente');
create policy demandes_update on public.demandes_solidaires for update using (public.current_role() in ('admin','comptable'));

-- cagnotte : grand livre append-only (aucune policy UPDATE / DELETE)
create policy cagnotte_read on public.cagnotte_mouvements for select using (
  utilisateur_id = auth.uid() or public.current_role() in ('admin','comptable'));
create policy cagnotte_insert_don on public.cagnotte_mouvements for insert with check (
  (type = 'contribution' and utilisateur_id = auth.uid())
  or public.current_role() in ('admin','comptable'));
revoke update, delete on public.cagnotte_mouvements from authenticated, anon;

-- livraisons
create policy livraisons_read on public.livraisons for select using (
  livreur_id = auth.uid() or public.current_role() in ('admin','comptable')
  or (public.current_role() = 'representant_prison' and exists (
      select 1 from public.commandes c where c.id = commande_id and c.prison_id = public.current_prison_id())));
create policy livraisons_livreur on public.livraisons for update using (livreur_id = auth.uid() or public.current_role() = 'admin'
  or (public.current_role() = 'representant_prison' and exists (
      select 1 from public.commandes c where c.id = commande_id and c.prison_id = public.current_prison_id())));
create policy livraisons_insert on public.livraisons for insert with check (public.current_role() = 'admin' or livreur_id = auth.uid());

-- parrainages / notifications / audit
create policy parrainages_own on public.parrainages for all using (parrain_id = auth.uid() or public.current_role() in ('admin','comptable'))
  with check (parrain_id = auth.uid());
create policy notifications_own on public.notifications for select using (utilisateur_id = auth.uid());
create policy notifications_mark on public.notifications for update using (utilisateur_id = auth.uid());
create policy audit_read on public.audit_logs for select using (public.current_role() in ('admin','comptable'));
create policy audit_insert on public.audit_logs for insert with check (profile_id = auth.uid());
revoke update, delete on public.audit_logs from authenticated, anon;

-- ===== Storage =====
insert into storage.buckets (id, name, public) values ('identites','identites', false), ('livraisons_preuves','livraisons_preuves', false)
  on conflict (id) do nothing;
create policy identites_owner on storage.objects for all using (
  bucket_id = 'identites' and ((storage.foldername(name))[1] = auth.uid()::text or public.current_role() = 'admin'))
  with check (bucket_id = 'identites' and (storage.foldername(name))[1] = auth.uid()::text);
create policy preuves_livreur on storage.objects for insert with check (
  bucket_id = 'livraisons_preuves' and public.current_role() = 'livreur' and (storage.foldername(name))[1] = auth.uid()::text);
create policy preuves_read on storage.objects for select using (
  bucket_id = 'livraisons_preuves' and public.current_role() in ('admin','representant_prison','comptable','livreur'));

-- Realtime pour les tournées livreurs
alter publication supabase_realtime add table public.commandes;
