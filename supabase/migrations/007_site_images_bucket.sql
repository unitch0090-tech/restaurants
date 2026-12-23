-- Bucket site-images (public en lecture)
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do nothing;

-- Lecture publique
drop policy if exists "Lecture publique site images" on storage.objects;
create policy "Lecture publique site images"
on storage.objects for select to public
using (bucket_id = 'site-images');

-- Admin upload
drop policy if exists "Admin upload site images" on storage.objects;
create policy "Admin upload site images"
on storage.objects for insert to authenticated
with check (bucket_id = 'site-images' and public.is_admin());

-- Admin update
drop policy if exists "Admin update site images" on storage.objects;
create policy "Admin update site images"
on storage.objects for update to authenticated
using (bucket_id = 'site-images' and public.is_admin());

-- Admin delete
drop policy if exists "Admin delete site images" on storage.objects;
create policy "Admin delete site images"
on storage.objects for delete to authenticated
using (bucket_id = 'site-images' and public.is_admin());

notify pgrst, 'reload schema';
