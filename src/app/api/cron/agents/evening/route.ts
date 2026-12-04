import { handleAgents } from '../run';

export const maxDuration = 60;
export function GET(request: Request) { return handleAgents(request, 'evening'); }
