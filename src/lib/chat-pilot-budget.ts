import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { PILOT_CAP_NANODOLLARS, PILOT_COST_NANODOLLARS } from './chat-ai-pilot';

export async function reserveChatPilotBudget(nanodollars: number): Promise<boolean> {
  if (nanodollars !== PILOT_COST_NANODOLLARS || nanodollars > PILOT_CAP_NANODOLLARS) return false;
  try {
    const result = await db.execute(sql`
      INSERT INTO public.alwasil_chat_pilot_budget (period, reserved_nano, last_call_at)
      VALUES (to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM'), ${nanodollars}, now())
      ON CONFLICT (period) DO UPDATE
        SET reserved_nano = alwasil_chat_pilot_budget.reserved_nano + EXCLUDED.reserved_nano,
            last_call_at = EXCLUDED.last_call_at
        WHERE alwasil_chat_pilot_budget.reserved_nano <= ${PILOT_CAP_NANODOLLARS} - EXCLUDED.reserved_nano
          AND alwasil_chat_pilot_budget.last_call_at <= EXCLUDED.last_call_at - interval '3 seconds'
      RETURNING period
    `);
    return result.rows.length === 1;
  } catch {
    // Missing migration, DB outage, or denied reservation: never call the API.
    return false;
  }
}
