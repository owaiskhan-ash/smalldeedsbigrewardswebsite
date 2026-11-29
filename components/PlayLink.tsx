import { PLAY_URL } from '@/lib/site';
import { ArrowRight, Play } from './Icons';

/**
 * The Android build, offered in the reader's own voice rather than as an
 * imported store graphic. Same wording in the footer and on phones.
 */
export default function PlayLink() {
  return (
    <a
      className="play-link"
      href={PLAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Get the Small Deeds app on Google Play"
    >
      <span className="play-glyph" aria-hidden>
        <Play size={12} />
      </span>
      <span className="play-txt">
        <b>Get it on Google Play</b>
        <span>Android app</span>
      </span>
      <ArrowRight size={13} className="play-go" />
    </a>
  );
}
