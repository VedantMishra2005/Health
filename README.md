# HEALTHSETU (MVP, in progress)
## Setup
1. `npm install`
2. Create a Supabase project. In the SQL editor run `supabase/migrations/001_schema.sql`, then `supabase/seed.sql` (demo data, labelled fictional).
3. Copy `.env.example` to `.env.local` and fill in the Supabase values. The service-role key is server-only.
4. `npm run dev`
## Make an admin / staff
Register normally, then in SQL: `update profiles set role='admin' where id='<user uuid>';`
Staff: set `role='staff'` and `insert into collection_staff(id,qualification) values('<uuid>','<verified qualification>');`
## Remove demo data
`delete from laboratories where is_demo;` (cascades to offerings).
## Security model
Customers read prices only from the `public_offerings` view, which has no partner rate. The base table is admin-only under RLS. Bookings, payments and reports are written only by server routes using the service role.
## Not yet built
See the status list in the chat. Payments run in demo mode until Razorpay keys are added.

## Run order (updated)
Run in Supabase SQL editor, in order: `001_schema.sql`, `002_auth_and_views.sql`, then `seed.sql`.
In Supabase: Authentication > Providers > Email > turn OFF "Confirm email" for easy local testing.

## Admin, staff, alerts
- Make yourself admin (Supabase SQL editor, after registering on the site):
  `update profiles set role='admin' where id=(select id from auth.users where email='YOUR@EMAIL');`
- Admin panel: /admin (bookings, labs, tests and prices, staff). Staff panel: /staff.
- Add staff in /admin > Staff using the email they registered with.
- Telegram alerts to your phone on every new booking: in Telegram talk to @BotFather, send /newbot, copy the token. Send any message to your bot, then open https://api.telegram.org/bot<TOKEN>/getUpdates and copy "chat":{"id":...}. Put both in .env.local (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) and restart.
- WhatsApp: admin panel has one-tap "WhatsApp collector" and "WhatsApp customer" buttons with the message prefilled. Fully automatic WhatsApp needs a paid WhatsApp Business API provider.
