import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';

const sql = neon('postgresql://test:test@db-unavailable.invalid/test');
export const db = drizzle({ client: sql, schema });
