import { NextResponse } from 'next/server';
import { pool } from '../../../../lib/db';
import { BookingError, loadSettings, loadCatalog, eligibleStaff, loadDay, buildItinerary, findSlots } from '../../../../lib/booking/engine';
import { addDays, todayIn } from '../../../../lib/booking/time';
import { errorResponse } from '../../../../lib/booking/http';

// GET /api/booking/availability/month?month=YYYY-MM&serviceIds=1,2&staffId=3|any
// Brief 3.4: per-day count of free start times, so the calendar can mark days
// with free slots and grey out fully booked ones. Read-only; same engine as the
// single-day endpoint, so both always agree.
const CONCURRENCY = 6;

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month') || '';
    const serviceIds = (searchParams.get('serviceIds') || '').split(',').filter(Boolean).map(Number);
    const staffParam = searchParams.get('staffId') || 'any';
    if (!/^\d{4}-\d{2}$/.test(month)) throw new BookingError('invalid_input', 400, { field: 'month' });
    if (!serviceIds.length || serviceIds.some(n => !Number.isInteger(n))) throw new BookingError('invalid_services');

    const db = pool();
    const [settings, catalog] = await Promise.all([loadSettings(db), loadCatalog(db)]);
    const itin = buildItinerary(serviceIds, catalog);
    let staff = await eligibleStaff(db, serviceIds);
    if (staffParam !== 'any') {
      staff = staff.filter(s => s.id === Number(staffParam));
      if (!staff.length) throw new BookingError('staff_not_eligible', 422);
    }

    const today = todayIn(settings.timezone);
    const horizon = addDays(today, settings.booking_horizon_days);
    const [y, m] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const dates = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${month}-${String(d).padStart(2, '0')}`;
      if (ds >= today && ds <= horizon) dates.push(ds);
    }

    const days = {};
    for (let i = 0; i < dates.length; i += CONCURRENCY) {
      await Promise.all(dates.slice(i, i + CONCURRENCY).map(async (ds) => {
        const day = await loadDay(db, ds, settings);
        days[ds] = findSlots(day, itin, settings, staff).length;
      }));
    }

    return NextResponse.json({ month, horizon, days }, { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    return errorResponse(err);
  }
}
