-- Extrait gratuit / bande-annonce publique d'un produit
alter table products add column if not exists preview_path text;
-- Commandes offertes : le destinataire reçoit les codes d'accès
alter table orders add column if not exists gift_name text;
alter table orders add column if not exists gift_email text;
alter table orders add column if not exists gift_message text;
