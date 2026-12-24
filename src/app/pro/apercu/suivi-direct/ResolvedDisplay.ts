import type {VerifiedVerse} from '@/lib/quran-prelive-provider';
import type {Tracker} from './VerseTracker';
// Render only exact resolved verse and approved named translation, never substitute predicted text.
export function resolveDisplay(state:Tracker,verse:VerifiedVerse|null,nowMs:number):VerifiedVerse|null{
 if(!state.visible||!['confirmed','manual'].includes(state.status)||!verse||verse.key!==state.visible||verse.provider!=='Quran Foundation'||!verse.translationName.trim()||!verse.rightsReference.trim()||!Number.isFinite(nowMs)||verse.rightsReviewedUntilMs<=nowMs||verse.fetchedAtMs>nowMs||nowMs-verse.fetchedAtMs>15000)return null;
 return verse;
}
