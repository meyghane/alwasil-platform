import Link from 'next/link';

export default function ResetPasswordPage() {
 return <main className="container" style={{ maxWidth: 570, padding: '4rem 1rem' }}>
  <h1>Retrouver ton accès</h1>
  <p>La réinitialisation en ligne est désactivée. Si tes identifiants ne fonctionnent plus, contacte l’administration Al-Wasil. N’indique jamais ton ancien mot de passe dans le message.</p>
  <p><Link href="/contact">Contacter Al-Wasil</Link></p>
  <p><Link href="/modo/login">Retour à la connexion</Link></p>
 </main>;
}
