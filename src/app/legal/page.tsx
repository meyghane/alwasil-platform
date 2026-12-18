import type { Metadata } from 'next';
import { CookiePreferencesButton } from '@/components/CookieConsent';

export const metadata: Metadata = {
  title: 'Mentions légales et confidentialité | Al-Wasil',
  description: 'Mentions légales, politique de confidentialité et conditions d’utilisation du site Al-Wasil.',
  alternates: { canonical: 'https://al-wasil.fr/legal' },
  openGraph: { title: 'Mentions légales et confidentialité | Al-Wasil', description: 'Informations légales et règles de confidentialité du site.', url: 'https://al-wasil.fr/legal', type: 'website' },
};

export default function LegalPage() {
 return (
 <div className="container" style={{ padding: '2rem 1rem', maxWidth: '760px' }}>
 <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>Informations légales</h1>

 {[
 {
 id: 'mentions',
 title: ' Mentions légales',
 content: [
 { h: 'Éditeur du site', p: 'Al-Wasil Platform est un projet communautaire indépendant sans but lucratif, développé à titre personnel. Hébergé sur Vercel (San Francisco, CA, USA).' },
 { h: 'Contact', p: 'Pour toute question : via le formulaire de contact sur le site.' },
 { h: 'Hébergeur', p: 'Vercel Inc., 340 Pine Street Suite 701, San Francisco, California 94104, USA.' },
 ],
 },
 {
 id: 'confidentialite',
 title: ' Politique de confidentialité & RGPD',
 content: [
 { h: 'Données collectées', p: 'Lorsque vous utilisez un formulaire, Al-Wasil traite les informations que vous transmettez pour pouvoir répondre à votre demande. La mesure d’audience est facultative et distincte de ces traitements.' },
 { h: 'Cookies et mesure d’audience', p: 'Le site utilise des traceurs techniques nécessaires à son fonctionnement et enregistre votre préférence de mesure d’audience dans votre navigateur pendant 180 jours. La statistique facultative sert à comprendre la fréquentation et à améliorer le site. Sans accord, elle est désactivée. Si Google Analytics est activé, Google, via Google Tag Manager, peut recevoir des données de fréquentation de la page d’accueil après votre accord. Cette mesure ne sert pas au ciblage publicitaire. Vous pouvez choisir ou retirer votre accord à tout moment via « Gérer mes cookies », sans empêcher l’utilisation du site.' },
 { h: 'Vos droits', p: 'Conformément au RGPD, vous disposez d\'un droit d\'accès, de rectification, de suppression et de portabilité de vos données. Pour exercer ces droits, contactez-nous via le formulaire.' },
 { h: 'Conservation', p: 'Les données des formulaires sont conservées 12 mois maximum, puis supprimées.' },
 { h: 'Pilote de connexion avec Google', p: 'Al-Wasil prépare un essai de connexion Google dans un espace de test séparé, réservé aux comptes préalablement autorisés. Ce pilote n’est pas ouvert au public. La navigation sur le site public ne requiert pas de compte Google.' },
 { h: 'Données et finalité du pilote', p: 'Si vous participez à l’essai et choisissez de vous connecter, le choix du compte se fait chez Google. L’identifiant fourni par Google, votre adresse e-mail vérifiée et les informations techniques de session servent uniquement à vérifier votre accès, à maintenir votre connexion et à protéger le pilote. Votre mot de passe Google n’est pas transmis à Al-Wasil. Le pilote ne demande pas l’accès à Gmail, Drive ou vos contacts et n’utilise pas vos données Google à des fins publicitaires.' },
 { h: 'Fin du test, retrait et droits', p: 'Les comptes et données de connexion créés pour le pilote ont vocation à être supprimés à la fin de l’essai. Vous pouvez vous déconnecter, demander le retrait de votre accès ou la suppression des données via le formulaire de contact ci-dessous, ou retirer l’accès depuis les paramètres de votre compte Google. Pour exercer vos droits d’accès, de rectification, d’effacement ou tout autre droit applicable, utilisez ce même formulaire. Vous pouvez également adresser une réclamation à la CNIL.' },
 ],
 },
 {
 id: 'cgu',
 title: ' Conditions Générales d\'Utilisation',
 content: [
 { h: 'Accès au service', p: 'Al-Wasil est accessible gratuitement à tout utilisateur disposant d\'un accès internet. Tous les frais liés à l\'accès sont à la charge de l\'utilisateur.' },
 { h: 'Contenu', p: 'Les informations publiées sur Al-Wasil sont issues de sources communautaires. Bien que nous fassions notre possible pour vérifier leur exactitude, nous recommandons de toujours confirmer les informations (horaires, créneaux, tarifs) directement auprès des établissements concernés.' },
 { h: 'Responsabilité', p: 'Al-Wasil ne peut être tenu responsable des informations incorrectes ou obsolètes. Les liens vers des sites tiers sont fournis à titre indicatif.' },
 { h: 'Propriété intellectuelle', p: 'Le code source, les designs et les contenus éditoriaux d\'Al-Wasil sont la propriété de leurs auteurs respectifs. La réutilisation sans autorisation est interdite.' },
 ],
 },
 ].map(section => (
 <section key={section.id} id={section.id} style={{ marginBottom: '3rem', paddingTop: '1rem' }}>
 <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '2px solid var(--border-color)' }}>
 {section.title}
 </h2>
 {section.content.map(item => (
 <div key={item.h} style={{ marginBottom: '1.25rem' }}>
 <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.35rem', color: 'var(--text-primary)' }}>{item.h}</h3>
 <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{item.p}</p>
 </div>
 ))}
 {section.id === 'confidentialite' && <CookiePreferencesButton />}
 </section>
 ))}

 <div style={{ padding: '1.25rem', borderRadius: '0.75rem', backgroundColor: '#f5f5f4', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
 Dernière mise à jour : mars 2026. Pour toute question légale, utilisez notre{' '}
 <a href="/contact" style={{ color: '#7652CA', fontWeight: 600, textDecoration: 'none' }}>formulaire de contact</a>.
 </div>
 </div>
 );
}
