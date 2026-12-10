import { NextResponse } from 'next/server';
import { requireStaff } from '../../../lib/staff-auth';
import { listTeam, createStaff } from '../../../lib/booking/team';
import { errorResponse, assertSameOrigin } from '../../../lib/booking/http';

export async function GET() {
  const { deny } = await requireStaff({ owner: true });
  if (deny) return deny;
  try {
    return NextResponse.json({ team: await listTeam() }, { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}

// POST { name, title_de, title_en?, bio_de?, bio_en?, bookable? } -> owner adds a staff member.
export async function POST(req) {
  const { session, deny } = await requireStaff({ owner: true });
  if (deny) return deny;
  try {
    await assertSameOrigin();
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({ staff: await createStaff(session, body) }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
