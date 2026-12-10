import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
 return {
 rules: [
 {
 userAgent: '*',
 allow: '/',
 },
 // Exploration pour la recherche ChatGPT, distincte du robot d'entraînement GPTBot.
 { userAgent: 'OAI-SearchBot', allow: '/' },
 // Conserver les règles existantes pour les autres robots.
 { userAgent: 'GPTBot', allow: '/' },
 { userAgent: 'ChatGPT-User', allow: '/' },
 { userAgent: 'ClaudeBot', allow: '/' },
 { userAgent: 'anthropic-ai', allow: '/' },
 { userAgent: 'PerplexityBot', allow: '/' },
 { userAgent: 'GoogleOther', allow: '/' },
 { userAgent: 'Googlebot', allow: '/' },
 ],
 sitemap: 'https://al-wasil.fr/sitemap.xml',
 };
}
