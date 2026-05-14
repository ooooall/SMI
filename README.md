# SMI Messenger

Next.js 14 SaaS messenger baseline with Supabase Auth, Realtime, Storage and PWA support.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Required setup

1. Create a Supabase project in Stockholm or Frankfurt.
2. Disable `Confirm email` in `Authentication -> Providers -> Email`.
3. Run `supabase/schema.sql` in the SQL editor.
4. Create PWA icons from `public/icons/source-icon.svg` if you need production raster assets.
