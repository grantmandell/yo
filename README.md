# Omen — Industrial Permit Leads Dashboard

Live building permit monitoring across 5 US cities, filtered for hydraulic and industrial equipment keywords. Built for Omen's hydraulic fluid testing sales team.

## Deploy to Vercel (2 minutes)

**Option A — Vercel CLI**
```bash
unzip permit-leads.zip
cd permit-leads
npm install -g vercel
vercel
```

**Option B — GitHub**
1. Push this folder to a GitHub repo
2. Go to vercel.com → New Project → import repo
3. Hit Deploy — no config needed

**Run locally**
```bash
npm install
npm run dev
# Open http://localhost:3000
```

## Cities covered
- Chicago, IL — `data.cityofchicago.org`
- New York City, NY — `data.cityofnewyork.us`
- Austin, TX — `data.austintexas.gov`
- San Francisco, CA — `data.sfgov.org`
- Seattle, WA — `data.seattle.gov`

All data is from official government open data portals (Socrata). Free, no API key needed.

## Keywords (customizable in UI)
hydraulic · press · stamping · manufacturing · industrial · machine shop · fabrication · crane · compressor · injection mold · cnc · conveyor

## What each permit record shows
- Full address + Google Maps link
- Work description (where the hydraulic/industrial keywords matched)
- Contractor name and phone (where available)
- Estimated project cost
- Permit issue date
- Google Search link to find contact info

## Workflow for Omen
1. Filter by keyword (start with "hydraulic" + "press")
2. Note contractor name + address
3. If no phone listed → click "Search" to Google the business
4. Export CSV → paste into Apollo or Clay for bulk phone/email enrichment
5. Call same day — these are fresh permits issued in the last 30-90 days

## Adding more cities
Any city on the Socrata platform can be added in `lib/cities.js`. Add a new entry to the `CITIES` array with the correct endpoint and field names.
