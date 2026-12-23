-- Bucket avatars (public en lecture)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Lecture publique
drop policy if exists "Lecture publique avatars" on storage.objects;
create policy "Lecture publique avatars"
on storage.objects for select to public
using (bucket_id = 'avatars');

-- Chacun peut uploader son propre avatar
drop policy if exists "Chacun upload son avatar" on storage.objects;
create policy "Chacun upload son avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Chacun peut mettre à jour son propre avatar
drop policy if exists "Chacun met à jour son avatar" on storage.objects;
create policy "Chacun met à jour son avatar"
on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Chacun peut supprimer son propre avatar
drop policy if exists "Chacun supprime son avatar" on storage.objects;
create policy "Chacun supprime son avatar"
on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

notify pgrst, 'reload schema';
