# GramConnect – Digital Complaint Portal (React, server-rendered)

Vite + React + React Router, rendered on the server by Express (`server.js`).
The Express server also proxies `/api/*` to the FastAPI backend
(`../Gram-Connect-Backend`), so the browser only ever talks to one origin.

## Run
Start the backend first (see its README), then:
```
npm install
npm run dev                      # SSR + hot reload  -> http://localhost:5173
npm run build && npm start       # production SSR server
```
Env: `API_URL` (backend, default http://localhost:8000), `PORT` (default 5173).
Set `VITE_USE_MOCK_API=true` in `.env` to run without a backend (localStorage mock).

## How SSR works here
- `src/entry-server.jsx` renders the app to HTML; `src/entry-client.jsx` hydrates it.
- `server.js` preloads data for a page (currently `/status` -> complaints) and embeds it as
  `window.__INITIAL_DATA__`, so the page arrives with real content.
- Language is stored in the `gc_lang` cookie so the server renders the right language.
- Login sessions stay in `sessionStorage` (browser only), so member/SHG pages render a
  placeholder on the server and fill in after hydration.
- Anything browser-only (storage, geolocation, `window`) must run inside effects/handlers.
