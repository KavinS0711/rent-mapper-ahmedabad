-- 10 test pins for trying every feature of the map.
-- Run in the Supabase SQL Editor (inserts from there skip the 3-per-hour limit).
--
-- Tap and hold on Navrangpura (23.037, 72.560) and, if no other pins are nearby, you should see:
--   0 bed  -> hidden (only 2 pins)
--   1 bed  -> median ₹15,000 from 3 pins   (odd count: middle value)
--   2 bed  -> median ₹26,500 from 4 pins   (even count: average of the middle two)
--   6 bed  -> not counted: it's in Bopal, about 9 km away, and its label shows Indian grouping (₹1,50,000)

insert into public.pins (lat, lng, rent, bedrooms) values
  -- 2 bed, around Navrangpura
  (23.037, 72.560, 22000, 2),
  (23.039, 72.562, 25000, 2),
  (23.035, 72.558, 28000, 2),
  (23.040, 72.557, 32000, 2),
  -- 1 bed, around Navrangpura
  (23.036, 72.563, 12000, 1),
  (23.038, 72.556, 15000, 1),
  (23.034, 72.561, 18000, 1),
  -- 0 bed (studio), around Navrangpura: only 2, so they should be hidden
  (23.041, 72.561,  8000, 0),
  (23.033, 72.559,  9500, 0),
  -- 6 bed, far away in Bopal
  (23.033, 72.470, 150000, 6);

-- To remove these test pins later, run:
-- delete from public.pins
-- where (lat, lng, rent, bedrooms) in (
--   (23.037, 72.560, 22000, 2), (23.039, 72.562, 25000, 2), (23.035, 72.558, 28000, 2),
--   (23.040, 72.557, 32000, 2), (23.036, 72.563, 12000, 1), (23.038, 72.556, 15000, 1),
--   (23.034, 72.561, 18000, 1), (23.041, 72.561,  8000, 0), (23.033, 72.559,  9500, 0),
--   (23.033, 72.470, 150000, 6)
-- );
