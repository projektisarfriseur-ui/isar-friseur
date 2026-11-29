import { NextResponse } from 'next/server';
import { supabaseServer } from '../../../lib/supabase-auth';
import { assertSameOrigin, errorResponse } from '../../../lib/booking/http';
import { mustChangePassword } from '../../../lib/staff-auth';
import { supa } from '../../../lib/supabase';

// Sets the signed-in user's password (after an invite / reset link).
export async function POST(req) {
  try {
    await assertSameOrigin();
    const { password } = await req.json().catch(() => ({}));
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return NextResponse.json({ error: 'weak_password' }, { status: 400 });
    }
    const supabase = await supabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      const code = error.code === 'weak_password' ? 'weak_password'
        : error.code === 'same_password' ? 'same_password' : 'update_failed';
      return NextResponse.json({ error: code }, { status: 400 });
    }
    if (mustChangePassword(user)) {
      // Temporary password replaced: lift the lock (service role, merges app_metadata).
      const { error: metaErr } = await supa().auth.admin.updateUserById(user.id, { app_metadata: { must_change_password: false } });
      if (metaErr) return NextResponse.json({ error: 'update_failed' }, { status: 500 });
      await supabase.auth.refreshSession();
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
