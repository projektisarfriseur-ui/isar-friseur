// Owner-only staff account management. Accounts are invite-only (no public
// staff sign-up). The owner gets a single-use link to hand to the employee,
// who then chooses their own password; we never see or store it.
import { pool, withTransaction } from '../db';
import { supa } from '../supabase';
import { BookingError } from './engine';

export async function listTeam() {
  const { rows } = await pool().query(`
    select s.id, s.display_name, s.slug, s.photo_url, s.bookable, s.archived_at,
           u.email, u.last_sign_in_at, u.banned_until,
           exists (select 1 from booking.role_assignments r
                    where r.user_id = s.user_id and r.revoked_at is null) as has_access
      from booking.staff s
      left join auth.users u on u.id = s.user_id
     where s.archived_at is null
     order by s.sort_order, s.id`);
  return rows.map(r => ({
    id: Number(r.id),
    name: r.display_name,
    slug: r.slug,
    photo_url: r.photo_url,
    bookable: r.bookable,
    email: r.email,
    lastSignInAt: r.last_sign_in_at,
    access: r.email && r.has_access && !(r.banned_until && new Date(r.banned_until) > new Date()) ? 'active' : r.email ? 'revoked' : 'none',
  }));
}

function confirmLink(origin, hashedToken, type) {
  const u = new URL('/admin/auth/confirm', origin);
  u.searchParams.set('token_hash', hashedToken);
  u.searchParams.set('type', type);
  return u.toString();
}

async function audit(db, actor, action, entityId, reason = null) {
  await db.query(
    `insert into booking.audit_events (actor_user_id, action, entity, entity_id, reason) values ($1, $2, 'staff', $3, $4)`,
    [actor, action, String(entityId), reason]);
}

// Create (or re-issue) access for one staff member and return a setup link.
export async function inviteStaff(owner, staffId, email, origin) {
  const addr = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) throw new BookingError('invalid_input', 400, { field: 'email' });

  const { rows: [staff] } = await pool().query(
    `select s.id, s.user_id, u.email from booking.staff s left join auth.users u on u.id = s.user_id
      where s.id = $1 and s.archived_at is null`, [staffId]);
  if (!staff) throw new BookingError('not_found', 404);
  if (staff.user_id && staff.email && staff.email.toLowerCase() !== addr) {
    throw new BookingError('staff_has_other_account', 409, { email: staff.email });
  }

  const admin = supa().auth.admin;
  let type = 'invite';
  let { data, error } = await admin.generateLink({ type: 'invite', email: addr });
  if (error && /already|registered|exists/i.test(error.message || '')) {
    type = 'recovery';
    ({ data, error } = await admin.generateLink({ type: 'recovery', email: addr }));
  }
  if (error || !data?.user) throw new BookingError('auth_provider_error', 502);
  const userId = data.user.id;

  // An account already tied to another staff profile can't be reused silently.
  const { rows: clash } = await pool().query(
    `select id from booking.staff where user_id = $1 and id <> $2`, [userId, staffId]);
  if (clash.length) throw new BookingError('account_linked_elsewhere', 409);

  if (data.user.banned_until) await admin.updateUserById(userId, { ban_duration: 'none' });

  await withTransaction(async (db) => {
    await db.query(`update booking.staff set user_id = $2 where id = $1`, [staffId, userId]);
    await db.query(`
      insert into booking.role_assignments (user_id, role, granted_by)
      select $1, 'hairdresser', $2
       where not exists (select 1 from booking.role_assignments
                          where user_id = $1 and role = 'hairdresser' and revoked_at is null)`,
      [userId, owner.userId]);
    await audit(db, owner.userId, type === 'invite' ? 'staff.invited' : 'staff.access_link', staffId);
  });

  return { link: confirmLink(origin, data.properties.hashed_token, type), type, email: addr };
}

// New password-setup link for an employee who forgot their password.
export async function resetStaffPassword(owner, staffId, origin) {
  const { rows: [staff] } = await pool().query(
    `select s.id, u.email from booking.staff s join auth.users u on u.id = s.user_id where s.id = $1`, [staffId]);
  if (!staff?.email) throw new BookingError('no_account', 409);
  return inviteStaff(owner, staffId, staff.email, origin);
}

// Offboarding access: revoke role, unlink, block sign-in. History stays (ADM-04).
export async function revokeStaff(owner, staffId) {
  const { rows: [staff] } = await pool().query(`select id, user_id from booking.staff where id = $1`, [staffId]);
  if (!staff?.user_id) throw new BookingError('no_account', 409);
  if (staff.user_id === owner.userId) throw new BookingError('cannot_revoke_self', 422);
  await withTransaction(async (db) => {
    await db.query(`update booking.role_assignments set revoked_at = now()
                     where user_id = $1 and role <> 'owner' and revoked_at is null`, [staff.user_id]);
    await db.query(`update booking.staff set user_id = null where id = $1`, [staffId]);
    await audit(db, owner.userId, 'staff.access_revoked', staffId);
  });
  await supa().auth.admin.updateUserById(staff.user_id, { ban_duration: '876000h' });
  return { ok: true };
}

// ------------------------------------------------------------------ new staff member
const slugify = (name) => name.toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'team';

const text = (v, max) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s.slice(0, max) : null;
};

// Owner adds a stylist: performs every active service and works the salon's
// opening hours until set otherwise, so they can be booked straight away.
export async function createStaff(owner, input) {
  const name = text(input?.name, 60);
  if (!name) throw new BookingError('invalid_input', 400, { field: 'name' });
  const titleDe = text(input?.title_de, 60);
  const titleEn = text(input?.title_en, 60) || titleDe;
  const bioDe = text(input?.bio_de, 600);
  const bioEn = text(input?.bio_en, 600) || bioDe;
  const bookable = input?.bookable !== false;

  return withTransaction(async (db) => {
    const base = slugify(name);
    const { rows: taken } = await db.query(`select slug from booking.staff where slug = $1 or slug like $1 || '-%'`, [base]);
    const used = new Set(taken.map(r => r.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;

    const { rows: [st] } = await db.query(`
      insert into booking.staff (slug, display_name, title_de, title_en, bio_de, bio_en, bookable, sort_order)
      values ($1, $2, $3, $4, $5, $6, $7,
              (select coalesce(max(sort_order), 0) + 1 from booking.staff where archived_at is null))
      returning id, slug, display_name, title_de, title_en, bio_de, bio_en, bookable`,
      [slug, name, titleDe, titleEn, bioDe, bioEn, bookable]);

    await db.query(`
      insert into booking.staff_services (staff_id, service_id)
      select $1, id from booking.services where archived_at is null
      on conflict do nothing`, [st.id]);
    await db.query(`
      insert into booking.working_rules (staff_id, weekday, start_local, end_local, valid_from, valid_to)
      select $1, weekday, start_local, end_local, valid_from, valid_to
        from booking.working_rules where staff_id is null`, [st.id]);

    await audit(db, owner.userId, 'staff.created', st.id, name);
    return { id: Number(st.id), slug: st.slug, name: st.display_name, title_de: st.title_de, title_en: st.title_en, bio_de: st.bio_de, bio_en: st.bio_en, bookable: st.bookable };
  });
}
