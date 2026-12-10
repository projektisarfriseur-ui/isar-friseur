import { NextResponse, after } from 'next/server';
import { requireStaff } from '../../../lib/staff-auth';
import { listAppointments } from '../../../lib/booking/admin';
import { createStaffBooking } from '../../../lib/booking/service';
import { sendBookingConfirmation } from '../../../lib/booking/notify';
import { errorResponse, assertSameOrigin } from '../../../lib/booking/http';
import { BookingError } from '../../../lib/booking/engine';

// GET ?from=ISO&to=ISO&staffId=&cancelled=1
export async function GET(req) {
  const { session, deny } = await requireStaff();
  if (deny) return deny;
  try {
    const q = new URL(req.url).searchParams;
    const from = new Date(q.get('from'));
    const to = new Date(q.get('to'));
    if (isNaN(from) || isNaN(to) || to <= from || to - from > 100 * 86400_000) throw new BookingError('invalid_input');
    const rows = await listAppointments(session, {
      from: from.toISOString(),
      to: to.toISOString(),
      staffId: q.get('staffId') || null,
      includeCancelled: q.get('cancelled') === '1',
    });
    return NextResponse.json({ appointments: rows }, { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}

// POST { date, time, serviceIds, staffId, source, notify, customer: { first_name, last_name, email?, phone?, message? } }
// Owner/admin adds a booking taken by phone or at the desk.
export async function POST(req) {
  const { session, deny } = await requireStaff();
  if (deny) return deny;
  try {
    await assertSameOrigin();
    const body = await req.json().catch(() => ({}));
    const result = await createStaffBooking(session, body);
    if (result.emailQueued) after(() => sendBookingConfirmation(result.reference).catch(e => console.error('[notify]', e?.message)));
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
