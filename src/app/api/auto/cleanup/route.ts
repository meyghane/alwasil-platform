import { afterCatalogueMutation } from '@/lib/catalog-mutation';
// GET /api/auto/cleanup
// Marque comme expirés les événements approuvés dont la date est passée.
// Appelé par Vercel Cron chaque nuit à 3h (voir vercel.json).

import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { and, eq, lt } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { runRetention } from '@/lib/retention-store';
import { isAdminLoggedIn } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = req.headers.get('authorization');
  const isCron = !!cronSecret && authorization === `Bearer ${cronSecret}`;
  if (!isCron && !(await isAdminLoggedIn())) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }
  const now = new Date();

  const retention = await runRetention(true, now);

  const expired = await db
    .update(items)
    .set({ status: 'expired', updatedAt: now })
    .where(and(eq(items.category, 'event'), eq(items.status, 'approved'), lt(items.dateStart, now)))
    .returning({ id: items.id });

  if (expired.length > 0) {
    revalidatePath('/events');
    revalidatePath('/');
  }

  const sync = expired.length ? await afterCatalogueMutation() : undefined;
  return NextResponse.json({ ok: true, today: now.toISOString().split('T')[0], expired: expired.length, retention, ...sync });
}
