import { NextResponse } from 'next/server';
import { customerAction } from '../../../lib/booking/notify';
import { errorResponse, assertSameOrigin } from '../../../lib/booking/http';

// POST /api/booking/manage  { t: <manage token>, action: 'confirm' | 'cancel' }
// The signed token from the e-mail is the only credential.
export async function POST(req) {
  try {
    await assertSameOrigin();
    const body = await req.json().catch(() => ({}));
    const result = await customerAction(body.t, body.action);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
