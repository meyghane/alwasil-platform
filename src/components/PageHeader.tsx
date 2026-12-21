'use client';

type PageHeaderProps = {
 title: string;
 titleAr?: string;
 eyebrow?: string;
 description?: string;
 color?: string;
 emoji?: string;
 count?: number;
 countLabel?: string;
};

const BANNERS: Record<string, string> = {
 'Événements': '/images/page-banners/events-v1.webp',
 'Solidarité': '/images/page-banners/solidarity-v1.webp',
 'Apprentissage': '/images/page-banners/education-v2.webp',
 'Hajj & Omra': '/images/page-banners/hajj-v1.webp',
 'Emploi': '/images/page-banners/jobs-v1.webp',
 'Santé': '/images/page-banners/health-v1.webp',
 'Justice & Droits': '/images/page-banners/justice-v1.webp',
 'Librairies': '/images/page-banners/bookshops-v1.webp',
 'Hijabi friendly': '/images/page-banners/hijabi-friendly-v1.webp',
 'Piscines Burkini': '/images/page-banners/pools-v1.webp',
 'Convertis': '/images/page-banners/convertis-v1.png',
 'Lieux de prière': '/images/page-banners/mosquees-v1.png',
};

export default function PageHeader({ title, titleAr, eyebrow, description, count, countLabel }: PageHeaderProps) {
 const hijabi = title === 'Hijabi friendly';
 const image = BANNERS[title] ?? '/images/page-banners/services-v1.webp';

 return (
  <header className={`page-banner${hijabi ? ' page-banner--hijabi' : ''}`} aria-labelledby="page-banner-title">
   <img src={image} alt="" className={`page-banner__image${title === 'Piscines Burkini' ? ' page-banner__image--pools' : ''}`} />
   <div className="page-banner__shade" aria-hidden="true" />
   <div className="page-banner__content">
    {!hijabi && <span className="page-banner__eyebrow">{eyebrow ?? 'AL-WASIL · ANNUAIRE COMMUNAUTAIRE'}</span>}
    <div className="page-banner__bottom">
     <div>
      {hijabi && <span className="page-banner__eyebrow">{eyebrow ?? 'Espace'}</span>}
      <h1 id="page-banner-title">{title}</h1>
      <div className="page-banner__meta">
       {titleAr && <span lang="ar" dir="rtl">{titleAr}</span>}
       {description && <p>{description}</p>}
      </div>
     </div>
     {count !== undefined && countLabel && (
      <div className="page-banner__count">
       <strong>{count}</strong>
       <span>{countLabel}</span>
      </div>
     )}
    </div>
   </div>
  </header>
 );
}
