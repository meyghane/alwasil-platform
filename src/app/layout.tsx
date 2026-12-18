import type { Metadata } from 'next';
import './globals.css';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import ChatBotWrapper from '@/components/ChatBotWrapper';
import CookieConsent from '@/components/CookieConsent';
import AlWasilAnalytics from '@/components/AlWasilAnalytics';

const BASE_URL = 'https://al-wasil.fr';

export const metadata: Metadata = {
 metadataBase: new URL(BASE_URL),
 title: {
 default: 'Al-Wasil - La plateforme de la communauté musulmane en France',
 template: '%s | Al-Wasil',
 },
 description: 'Librairies islamiques, piscines burkini, Hajj & Omra, psychologues, hijama, roqya, événements et solidarité. La plateforme de référence pour les musulmans de France.',
 keywords: [
 'librairie islamique Paris', 'piscine burkini Île-de-France',
 'hijama certifié Paris', 'psychologue musulman', 'roqya char\'iyya France',
 'Hajj 2027 France', 'Omra 2026-2027', 'offres Hajj Omra vérifiées',
 'cagnotte islamique', 'événements islamiques France', 'cours arabe Paris',
 'solidarité musulmane', 'plateforme communauté musulmane France', 'Al-Wasil',
 ],
 authors: [{ name: 'Al-Wasil' }],
 creator: 'Al-Wasil Platform',
 openGraph: {
 type: 'website',
 locale: 'fr_FR',
 siteName: 'Al-Wasil',
 title: 'Al-Wasil - La plateforme de la communauté musulmane en France',
 description: 'Librairies islamiques, piscines burkini, Hajj & Omra, psychologues, hijama, événements et solidarité.',
 images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Al-Wasil' }],
 },
 twitter: {
 card: 'summary_large_image',
 title: 'Al-Wasil - Communauté musulmane France',
 description: 'Librairies, piscines burkini, Hajj, psychologues, hijama…',
 images: ['/og-image.png'],
 },
 robots: {
 index: true,
 follow: true,
 googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
 },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
 const accountPreview = process.env.VERCEL_ENV === 'preview';
 return (
 <html lang="fr">
 <body>
 <Navigation accountPreview={accountPreview} />
 <main style={{ minHeight: 'calc(100vh - 4rem - 300px)' }}>
 <aside aria-label="Maintenance du catalogue" data-aw-maintenance="catalogue" style={{ background: '#f0e9fa', borderBottom: '1px solid #e2d7f5', color: '#392266', padding: '.6rem 1rem' }}>
  <p style={{ maxWidth: '74rem', margin: '0 auto', fontSize: '.84rem', lineHeight: 1.5 }}>
   <strong>Catalogue en maintenance.</strong> Certaines fiches sont temporairement indisponibles. Reprise complète prévue à partir du 1er janvier.
  </p>
 </aside>
 {children}
 </main>
 <Footer accountPreview={accountPreview} />
 <ChatBotWrapper />
 <CookieConsent />
 <AlWasilAnalytics />
 </body>
 </html>
 );
}
