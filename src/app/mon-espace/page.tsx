import type { Metadata } from 'next';
import SpacePreview from './SpacePreview';

export const metadata: Metadata = {
  title: 'Mon espace | Aperçu',
  robots: { index: false, follow: false },
};

export default function SpacePreviewPage() {
  return <SpacePreview />;
}
