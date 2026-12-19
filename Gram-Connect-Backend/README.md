# GramConnect Backend (FastAPI + Supabase)

REST API for the GramConnect frontend. Data, photo storage and user accounts all live in Supabase.

## Setup
1. Create a project at supabase.com.
2. Dashboard -> SQL Editor -> run `supabase/schema.sql` (tables + the `complaint-photos` bucket).
3. Dashboard -> Authentication -> Providers -> Email: keep enabled (email confirmation is bypassed by the API).
4. `copy .env.example .env` and fill in the URL, anon key and service-role key (Project Settings -> API).
5. Install and run (Python 3.10+):
```
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Interactive docs: http://localhost:8000/docs

## Endpoints
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/signup, /api/auth/login · GET /api/auth/me | Panchayat members |
| POST | /api/shg/auth/signup, /api/shg/auth/login · GET /api/shg/auth/me | SHG users |
| GET | /api/complaints | public |
| POST | /api/complaints (multipart: category, categoryKey, icon, description, address, latitude, longitude, photo) | public |
| POST | /api/complaints/{id}/accept | member |
| POST | /api/complaints/{id}/solve (multipart: solvedPhoto, resolution) | member |
| DELETE | /api/complaints/{id} | member |
| POST | /api/complaints/{id}/feedback (json: rating 1-5, comment) | public |
| GET / POST | /api/groups | member or SHG |
| DELETE | /api/groups/{id} | member |

## Notes
- **User IDs vs Supabase Auth:** Supabase Auth needs an email, so each User ID maps to a hidden, role-scoped email
  (`ravi@member.gramconnect.example.com`). Users never see it. The role is stored in `app_metadata` and checked on every request.
- The **service-role key bypasses RLS** and must stay on the server. RLS is enabled on the tables with no policies, so the public anon key cannot read them.
- `GET /api/complaints` is public (as in the original prototype); anyone can read complaints, including addresses. Consider restricting it before production.
