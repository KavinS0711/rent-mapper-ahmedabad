# Ahmedabad Rent Map

A crowdsourced, anonymous map of monthly rents across Ahmedabad.

**Live app:** [ahmedabad-rent.netlify.app](https://ahmedabad-rent.netlify.app)

![Median rents within 1 km of a point in Navrangpura](docs/screenshot.jpg)

*Shown with sample data.*

## Features

- Tap the map to add a rent and bedroom count, with no account needed
- Tap and hold (or right-click) to see median rents within 1 km, by bedroom count
- Filter by bedrooms and rent range, with markers coloured by rent
- Search for a locality or jump to your own location

## Privacy and abuse protection

- Pin coordinates are rounded to 3 decimal places (roughly 100 m)
- Row level security lets visitors read and add pins, but not edit or delete them
- Each visitor can add at most 3 pins an hour. Only a salted hash of the IP address is stored for this

## Built with

HTML, CSS and JavaScript, [Leaflet](https://leafletjs.com) with OpenStreetMap, [Supabase](https://supabase.com) and Netlify. Developed with Claude Code.

## Run it yourself

1. Create a Supabase project and run `schema.sql`, `policies.sql` and `limits.sql` in its SQL Editor, in that order.
2. In `index.html`, replace `SUPABASE_URL` and `SUPABASE_KEY` with your project's URL and publishable key.
3. Run `node serve.js` and open http://localhost:8080.

`seed.sql` adds test pins. Use it only on a test database.

## Test it

With Node.js 20 or later:

```bash
cd tests
npm install
npm test
```

The tests cover the page's logic and the database rules, including the pin limit and who can change what. The database tests run in a temporary in-memory Postgres and never connect to Supabase.

---

Started from a [NextWork](https://nextwork.ai/projects/a2eafa1c-e6af-42cb-9f09-2cd05725076c) guided project.
