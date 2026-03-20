# Exam Admin Upload Panel

A simple **Next.js + Tailwind + Supabase** admin panel for the MVP exam portal.

## Features

- Admin login (Supabase email/password)
- Dashboard summary cards
- Upload Students CSV/XLSX
- Upload Timetable CSV/XLSX
- Upload Seating Arrangement CSV/XLSX
- Upload history page
- Sample CSV downloads
- Row preview and validation
- Chunked inserts/upserts into Supabase

## 1) Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with your Supabase project values.

## 2) Required Supabase schema

Run the SQL schema you already generated in your Supabase SQL Editor first.

## 3) Make your first user admin

After signing up / creating a user in Supabase Auth, run:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR_AUTH_USER_UUID';
```

## 4) Expected file formats

### Students
Columns:
- enrollment_no
- full_name
- department
- program
- semester
- section
- email
- phone

### Timetable
Columns:
- session_title
- exam_type
- academic_year
- semester
- subject_code
- subject_name
- exam_date
- start_time
- end_time
- reporting_time
- notes

### Seating
Columns:
- enrollment_no
- subject_code
- exam_date
- room_no
- block_no
- bench_no
- seat_no
- building_name
- floor_no
- remarks

## 5) Notes

- This is intentionally simple for MVP.
- Uploads run from the client using the admin's authenticated session.
- Later, you should move upload processing into Edge Functions / server routes for stronger security and better performance.
