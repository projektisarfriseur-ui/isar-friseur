import { NextResponse, after } from 'next/server';
import { confirmHold } from '../../../../../lib/booking/service';
import { guestSession, errorResponse, assertSameOrigin } from '../../../../../lib/booking/http';
import { BookingError } from '../../../../../lib/booking/engine';
import { sendBookingConfirmation } from '../../../../../lib/booking/notify';

// POST /api/booking/holds/:id/confirm  (header: Idempotency-Key)
export async function POST(req, { params }) {
  try {
    await assertSameOrigin();
    const { id } = await params;
    const sessionDigest = await guestSession();
    if (!sessionDigest) throw new BookingError('hold_not_found', 404);
    const body = await req.json().catch(() => ({}));
    // No consent checkbox (owner, 7 Dec 2026): the form shows a privacy note with a link instead.
    const result = await confirmHold({
      holdId: id,
      sessionDigest,
      idempotencyKey: req.headers.get('idempotency-key'),
      customer: body,
      lang: body.lang,
    });
    // Thank-you mail goes out after the response; the outbox row keeps the outcome.
    if (result?.reference) after(() => sendBookingConfirmation(result.reference).catch(e => console.error('[notify]', e?.message)));
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
