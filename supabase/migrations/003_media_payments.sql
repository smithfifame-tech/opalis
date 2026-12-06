-- Photo de couverture téléversée par l'administrateur (référence interne : blob:… ou db:…)
alter table products add column if not exists cover_image text;
