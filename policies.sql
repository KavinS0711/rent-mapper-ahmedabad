-- Row level security policies for public.pins

-- Lets anyone using the publishable key read every pin.
create policy "anon can read pins"
  on public.pins
  for select
  to anon
  using (true);

-- Lets anyone using the publishable key add a pin; the table's check constraints still validate the values.
create policy "anon can add pins"
  on public.pins
  for insert
  to anon
  with check (true);
