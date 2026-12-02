# Dream League Soccor Season 1

Next.js static export with TypeScript, Tailwind CSS v4, GSAP and Supabase.

## Run the portal

1. Create or select a Supabase project. Run `supabase/migration.sql` then `supabase/points-adjustments.sql` and supabase/day-results.sql in SQL Editor, once each.
2. Copy `.env.example` to `.env.local`. Set the Supabase project URL and **publishable** key. Never use a secret or service role key here.
3. In Supabase Authentication URL Configuration, set the production URL and allow the local URL and any intended preview callback URL. Configure email delivery for confirmation links.
4. Run `npm ci` and `npm run dev`. For static hosting use `npm run build` and deploy `out/`. Set the same two public environment variables before every production build.
5. Register the organizer's account through the portal, confirm the email if required, then insert the account UUID from Authentication → Users into `public.organizers(user_id)` with the Supabase SQL editor. The organizer signs back in and opens Team Portal to review signup requests and /admin to publish results or apply point adjustments.

Teams register using one of the six fixed team choices and an email/password. After sign-in, submit a team request. Organizers should verify the requester offline before approval. One account can be approved per team. Email addresses and players' names never appear in public standings. Admins can cross-reference request IDs in Supabase Authentication.

Group standings use 3/1/0 points with goal difference, goals scored, then team ID ordering for fully tied records. The top four seed the semi-finals after all fifteen group results are official. Tied knockout games require a shootout winner. To correct a result once dependent knockout scores exist, clear those dependent scores first. All dates are Pakistan time.

## Windows quick start

Use Node.js 22 or newer. Extract the ZIP, then open PowerShell in this folder.

```powershell
npm ci
npm run dev
```

Visit http://localhost:3000 and http://localhost:3000/admin/. Without Supabase credentials the app runs with sample scores. Demo edits stay in the current tab.

To switch to live data, run the three SQL files above in order on a fresh Supabase project. Create the local configuration with:

```powershell
Copy-Item .env.example .env.local
```

Fill in the project URL and publishable key, then restart the dev server. Once the organizer account exists, replace ORGANIZER_AUTH_UUID with its real UUID in the SQL below and run it in Supabase SQL Editor.

```sql
insert into public.organizers (user_id)
values ('ORGANIZER_AUTH_UUID'::uuid)
on conflict (user_id) do nothing;
```

For production, set both NEXT_PUBLIC_SUPABASE variables in the hosting build environment, run npm run build and publish the out directory. Set the production origin and permitted auth redirects in Supabase Authentication. Before inviting teams, test email confirmation, organizer sign-in, publishing a matchday, and viewing the updated standings in a separate browser.
