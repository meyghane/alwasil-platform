import {newsletterPost} from '@/lib/newsletter-staging';
export const runtime='nodejs';
export function POST(req:Request){return newsletterPost(req,'unsubscribe');}
