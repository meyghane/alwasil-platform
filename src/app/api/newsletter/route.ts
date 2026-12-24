import { NextResponse } from 'next/server';
// Fail closed in all environments. No request body is read, no DB client or
// provider is imported; enabling live enrollment requires a reviewed change.
export async function POST() {
  return NextResponse.json({ error:'Les inscriptions à la newsletter ne sont pas encore ouvertes.' }, { status:503,headers:{'Cache-Control':'no-store'} });
}
