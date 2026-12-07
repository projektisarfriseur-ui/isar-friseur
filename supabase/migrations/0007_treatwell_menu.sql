-- 0007: Treatwell menu + team changes (design brief v3, 2.6 / 2.7).
-- NOT applied automatically. The booking DB is shared with production:
-- run only after the owner has approved the new menu (npm run db:migrate).
--
-- What it does
--  1. Categories: Damen · Farbe · Strähnen & Balayage · Herren · Pflege & Sonstiges
--  2. Services: upsert the 21 Treatwell services by slug (exact prices, minutes
--     as on Treatwell, one hands-on phase in a chair). Old services that are not
--     on Treatwell are archived (kept for history, no longer bookable).
--  3. Staff: Haji and Sascha archived; Zain added (Friseurmeister); Karam becomes
--     Friseurmeister; Khalid not bookable until he has a photo (brief 2.7).
--  4. Salon address spelling: "Fraunhoferstraße 14".
-- TO CONFIRM with the owner: who performs which service (default = everyone),
-- Zain's working hours (default = salon hours), colour processing phases.


-- 1) Categories
insert into booking.service_categories (key, name_de, name_en, sort_order) values
  ('women', 'Damen', 'Women', 1),
  ('color', 'Farbe', 'Colour', 2),
  ('highlights', 'Strähnen & Balayage', 'Highlights & balayage', 3),
  ('men', 'Herren', 'Men', 4),
  ('care', 'Pflege & Sonstiges', 'Care & more', 5)
on conflict (key) do update
  set name_de = excluded.name_de, name_en = excluded.name_en,
      sort_order = excluded.sort_order, visible = true, archived_at = null;

-- 2) Services
create temp table tw_menu (cat text, slug text, name_de text, name_en text, euros int, minutes int, sort int) on commit drop;
insert into tw_menu values
    ('women', 'damen-waschen-schneiden', 'Waschen & Schneiden', 'Wash & cut', 41, 40, 1),
    ('women', 'damen-waschen-foehnen', 'Waschen & Föhnen', 'Wash & blow-dry', 45, 40, 2),
    ('women', 'damen-waschen-schneiden-foehnen', 'Waschen, Schneiden & Föhnen', 'Wash, cut & blow-dry', 66, 60, 3),
    ('color', 'ansatzfarbe-schneiden', 'Ansatzfarbe & Schneiden', 'Root colour & cut', 118, 100, 1),
    ('color', 'ansatzfarbe-foehnen', 'Ansatzfarbe & Föhnen', 'Root colour & blow-dry', 122, 100, 2),
    ('color', 'glossing-foehnen', 'Glossing & Föhnen', 'Glossing & blow-dry', 132, 100, 3),
    ('color', 'ansatzfarbe-schneiden-foehnen', 'Ansatzfarbe, Schneiden & Föhnen', 'Root colour, cut & blow-dry', 143, 120, 4),
    ('color', 'glossing-schneiden-foehnen', 'Glossing, Schneiden & Föhnen', 'Glossing, cut & blow-dry', 153, 120, 5),
    ('color', 'globalfarbe-schneiden-foehnen', 'Globalfarbe, Schneiden & Föhnen', 'All-over colour, cut & blow-dry', 173, 120, 6),
    ('highlights', 'straehnen-halber-kopf', 'Strähnen halber Kopf, Glossing & Föhnen', 'Half-head highlights, glossing & blow-dry', 280, 180, 1),
    ('highlights', 'straehnen-ganzer-kopf', 'Strähnen ganzer Kopf, Schnitt, Glossing & Föhnen', 'Full-head highlights, cut, glossing & blow-dry', 330, 210, 2),
    ('highlights', 'global-blondierung', 'Global-Blondierung, Glossing, Schneiden & Föhnen', 'All-over bleach, glossing, cut & blow-dry', 330, 150, 3),
    ('highlights', 'balayage-ganzer-kopf', 'Balayage ganzer Kopf, Schnitt, Glossing & Föhnen', 'Full-head balayage, cut, glossing & blow-dry', 350, 180, 4),
    ('men', 'herren-waschen-schneiden-foehnen', 'Waschen, Schneiden & Föhnen', 'Wash, cut & blow-dry', 36, 30, 1),
    ('men', 'herren-vip', 'VIP – Waschen, Schneiden & Föhnen', 'VIP – wash, cut & blow-dry', 55, 45, 2),
    ('men', 'bart-nassrasur', 'Bart Nassrasur', 'Wet beard shave', 30, 20, 3),
    ('men', 'herren-wellness-classic', 'Wellness-Paket Classic (Haarschnitt & Rasur)', 'Classic wellness package (haircut & shave)', 66, 60, 4),
    ('care', 'extensions-beratung', 'Damen – Extensions-Beratung', 'Women – extensions consultation', 25, 30, 1),
    ('care', 'herren-dauerwelle', 'Herren – Dauerwelle, Schneiden & Föhnen', 'Men – perm, cut & blow-dry', 128, 150, 2),
    ('care', 'damen-dauerwelle', 'Damen – Dauerwelle, Schneiden & Föhnen', 'Women – perm, cut & blow-dry', 203, 180, 3),
    ('care', 'keratinbehandlung', 'Damen – Keratinbehandlung', 'Women – keratin treatment', 300, 180, 4);

insert into booking.services (category_id, slug, name_de, name_en, price_mode, price_minor, sort_order)
select c.id, m.slug, m.name_de, m.name_en, 'exact', m.euros * 100, m.sort
  from tw_menu m join booking.service_categories c on c.key = m.cat
on conflict (slug) do update
  set category_id = excluded.category_id, name_de = excluded.name_de, name_en = excluded.name_en,
      price_mode = 'exact', price_minor = excluded.price_minor, sort_order = excluded.sort_order,
      visible = true, online_bookable = true, archived_at = null, updated_at = now();

-- One hands-on phase per service (Treatwell minutes = time in the chair).
delete from booking.service_phases p
 using booking.services s
 where p.service_id = s.id and p.variant_id is null
   and s.slug in (select slug from tw_menu);
insert into booking.service_phases (service_id, seq, kind, duration_min, needs_staff, customer_present, resource_group_id)
select s.id, 1, 'hands_on', m.minutes, true, true, g.id
  from tw_menu m
  join booking.services s on s.slug = m.slug
  cross join (select id from booking.resource_groups where key = 'chair') g;

update booking.services
   set archived_at = now(), online_bookable = false, updated_at = now()
 where archived_at is null and slug not in (select slug from tw_menu);

-- 3) Staff
update booking.staff set archived_at = now(), bookable = false, updated_at = now()
 where slug in ('haji', 'sascha') and archived_at is null;
update booking.staff set title_de = 'Friseurmeister', title_en = 'Master Stylist', updated_at = now()
 where slug = 'karam';
update booking.staff set bookable = false, updated_at = now() where slug = 'khalid';

insert into booking.staff (slug, display_name, title_de, title_en, photo_url, languages, sort_order)
values ('zain', 'Zain', 'Friseurmeister', 'Master Stylist', '/team/zain.webp', '{}', 4)
on conflict (slug) do nothing;
-- Order: Meister first, then Friseur (brief 2.7)
update booking.staff s set sort_order = o.n
  from (values ('gulay', 1), ('karam', 2), ('paula', 3), ('zain', 4), ('gjent', 5), ('khalid', 6)) as o(slug, n)
 where s.slug = o.slug;
update booking.staff set photo_url = '/team/' || slug || '.webp'
 where slug in ('gulay', 'karam', 'paula', 'zain', 'gjent');

-- TO CONFIRM: default = every active stylist performs every service.
insert into booking.staff_services (staff_id, service_id)
select st.id, s.id
  from booking.staff st
  cross join booking.services s
 where st.archived_at is null and s.archived_at is null
on conflict do nothing;

-- Zain works the salon hours until the owner sets real shifts.
insert into booking.working_rules (staff_id, weekday, start_local, end_local)
select st.id, r.weekday, r.start_local, r.end_local
  from booking.staff st
  cross join booking.working_rules r
 where st.slug = 'zain' and r.staff_id is null
   and not exists (select 1 from booking.working_rules w where w.staff_id = st.id);

-- 4) Address spelling
update booking.salon_settings set address = 'Fraunhoferstraße 14, 80469 München' where id = 1;

