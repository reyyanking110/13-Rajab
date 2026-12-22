import type { ReactNode } from 'react';
import { Reveal } from './Reveal';
import { OrnamentalDivider } from '../geometry/Geometry';
import './SectionHeading.css';

interface SectionHeadingProps {
  kicker: string;
  arabicKicker?: string;
  title: ReactNode;
  lead?: string;
  align?: 'center' | 'start';
}

export function SectionHeading({ kicker, arabicKicker, title, lead, align = 'center' }: SectionHeadingProps) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <Reveal variant="fade">
        <div className="section-heading__kicker-row">
          <span className="eyebrow">{kicker}</span>
          {arabicKicker && (
            <>
              <span className="section-heading__sep" aria-hidden="true">✦</span>
              <span className="section-heading__ar arabic-text" lang="ar">
                {arabicKicker}
              </span>
            </>
          )}
        </div>
      </Reveal>
      <Reveal delay={110} variant="blur">
        <h2 className="section-heading__title">{title}</h2>
      </Reveal>
      {align === 'center' && (
        <Reveal delay={180} variant="fade">
          <OrnamentalDivider className="section-heading__divider" />
        </Reveal>
      )}
      {lead && (
        <Reveal delay={220} variant="up">
          <p className="section-heading__lead">{lead}</p>
        </Reveal>
      )}
    </div>
  );
}
