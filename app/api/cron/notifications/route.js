import { NextResponse } from 'next/server';
import { queueDayBeforeReminders, drainOutbox } from '../../../lib/booking/notify';

// Daily (vercel.json): queue tomorrow's reminders, then send everything due
// (incl. retries of failed mails). Only Vercel Cron, holding CRON_SECRET.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  try {
    const queued = await queueDayBeforeReminders();
    const drained = await drainOutbox();
    return NextResponse.json({ queued, ...drained });
  } catch (err) {
    console.error('[cron/notifications]', err?.message || err);
    return NextResponse.json({ error: 'internal_error' }, { status: 500 });
  }
}
