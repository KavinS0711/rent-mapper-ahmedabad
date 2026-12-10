-- Change the allowed rent to ₹1,000 – ₹10,00,000 (inclusive) on an existing pins table.
-- Only needed for a database created with the old schema.sql; new setups get this rule from schema.sql.
-- It fails, changing nothing, if any existing pin is outside the new range. To list those first:
--   select * from public.pins where rent not between 1000 and 1000000;

alter table public.pins
  drop constraint pins_rent_check,
  add constraint pins_rent_check check (rent between 1000 and 1000000);
