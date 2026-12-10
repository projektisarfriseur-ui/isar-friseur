-- 0009: owner answers to the open questions (document of 7 Dec 2026).
-- NOT applied automatically. The booking DB is shared with production:
-- run with `npm run db:migrate` once the owner has seen the preview.
--
--  1. Khalid is the owner: shown first, title "Inhaber", bookable online.
--     New uniform team portraits (same wall, same pose) in public/team.
--  2. Haji and Sascha stay archived (0007). Dezho never had a booking profile.
--
-- Still open (needs data from the owner, not in this file):
--  - Admin role for Khalid and staff logins: the email addresses "follow".
--    Grant with scripts/staff-accounts.mjs once they arrive.

update booking.staff
   set title_de = 'Inhaber', title_en = 'Owner', bookable = true,
       photo_url = '/team/khalid.webp', updated_at = now()
 where slug = 'khalid';

update booking.staff s set sort_order = o.n, updated_at = now()
  from (values ('khalid', 0), ('gulay', 1), ('karam', 2), ('paula', 3), ('zain', 4), ('gjent', 5)) as o(slug, n)
 where s.slug = o.slug;

update booking.staff set archived_at = now(), bookable = false, updated_at = now()
 where slug in ('haji', 'sascha', 'dezho') and archived_at is null;
