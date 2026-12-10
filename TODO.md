# Planned changes

## Database

- [ ] **Rent range: ₹1,000 to ₹10,00,000.** Page side done and tested: the add-pin form refuses ₹500 and ₹10,00,001 and accepts ₹1,000 and ₹10,00,000. `schema.sql` has the new rule for fresh setups.
  **Still to do:** run `rent-range.sql` in the Supabase SQL Editor to change the live database. Until then, the database itself still accepts anything from ₹1 up (only the page enforces the new range). All 10 current pins are inside the new range, so it will apply cleanly.

## Growing past small numbers

- [ ] **Load more than the first 1,000 pins.** Supabase returns at most 1,000 rows per request. Options: load in pages until all are in, or only load pins inside the part of the map on screen (and reload as the map moves). The tap-and-hold medians need all pins within 1 km to be loaded.
- [ ] **Stop labels piling up.** Group nearby markers into counted clusters (Leaflet.markercluster), and/or only show rent labels when zoomed in. Already visible with the 10 seed pins around Navrangpura.
- [ ] **Heavy traffic on map tiles.** OpenStreetMap's own tile servers aren't meant for busy sites. Move to a tile provider with a free tier and keep the OpenStreetMap credit. Locality search uses OpenStreetMap's Nominatim service, which has the same kind of limit (about 1 search per second).

## Features

- [x] **Hint for tap and hold.** Bottom-left box: "Tap the map to add your rent · tap and hold to see local medians" on phones, click/right-click wording on computers. The × hides it for good on that browser.
- [x] **Filters.** Bottom-left "Filters" panel: tick bedroom counts and set a min/max rent; shows "Showing X of Y pins". Tap-and-hold medians still use all pins, whatever the filters (the popup says so).
- [x] **Colour markers by rent.** Four colours with a legend, bottom-right: under ₹15,000 (yellow), ₹15,000–₹30,000 (green), ₹30,000–₹60,000 (blue), ₹60,000 and up (purple). Colour-blind friendly.
- [x] **Search and my location.** Search box top-right finds a locality inside Ahmedabad and zooms to it, or says nothing was found. ◎ button under the zoom buttons centres the map on you with a blue dot. Tested: search with a real place and a nonsense one; location's "denied" message and drawing the dot. Not tested: a real location fix, because the test browser doesn't allow location access, so try ◎ once on your phone.
- [x] **Easier rent entry on phones.** The rent box opens the number keypad and shows Indian commas as you type (250000 → 2,50,000). The range is shown under the box.
