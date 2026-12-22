import { forwardRef, useId, type CSSProperties } from 'react';
import { GREETINGS, type CardTheme, type Language } from '../data/content';
import { CardVectorOrnaments } from './geometry/Geometry';

interface GreetingCardArtworkProps {
  lang: Language;
  message: string;
  theme: CardTheme;
}

/**
 * Fixed 1080x1350 canvas artwork.
 * Uses ONLY inline CSS styles and inline SVG so it can be serialized into a
 * standalone SVG <foreignObject> and exported to a high-resolution PNG identically.
 */
export const GreetingCardArtwork = forwardRef<HTMLDivElement, GreetingCardArtworkProps>(
  function GreetingCardArtwork({ lang, message, theme }, ref) {
    const g = GREETINGS[lang];
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const isIvory = theme === 'ivory';

    let bg: string;
    if (theme === 'emerald') {
      bg = 'radial-gradient(ellipse 95% 50% at 50% 4%, #1b6c4e 0%, #0d4a35 36%, #052d21 72%, #021a13 100%)';
    } else if (theme === 'midnight') {
      bg = 'radial-gradient(ellipse 90% 52% at 50% 8%, #174637 0%, #09291f 38%, #041710 74%, #010b08 100%)';
    } else {
      bg = 'radial-gradient(ellipse 90% 50% at 50% 0%, #fcf8ec 0%, #f5ecd4 48%, #eadbb5 85%, #dfcb9b 100%)';
    }

    const inkPrimary = isIvory ? '#0b3a2a' : '#f7f0dc';
    const inkGold = isIvory ? '#9c6c1b' : '#f1d27a';
    const lineColor = isIvory ? '#ad7e26' : '#e2bf68';
    const patternStroke = isIvory ? '#9d7223' : '#f3d27a';
    const patternOpacity = isIvory ? 0.07 : 0.055;

    // Responsive-to-text-length typography inside fixed artwork canvas
    const len = message.length;
    let msgSize: number;
    let msgLine: string;
    if (lang === 'ar') {
      msgSize = len > 290 ? 37 : len > 220 ? 41 : 46;
      msgLine = '1.82';
    } else if (lang === 'ur') {
      msgSize = len > 230 ? 29 : len > 170 ? 33 : 37;
      msgLine = '2.15';
    } else {
      msgSize = len > 290 ? 38 : len > 220 ? 43 : 49;
      msgLine = '1.36';
    }

    const rootStyle: CSSProperties = {
      position: 'relative',
      width: '1080px',
      height: '1350px',
      boxSizing: 'border-box',
      overflow: 'hidden',
      background: bg,
      color: inkPrimary,
      fontFamily: "'Cormorant Garamond Variable', Georgia, serif",
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '98px 118px 96px 118px',
      margin: 0,
    };

    return (
      <div ref={ref} style={rootStyle}>
        {/* Seamless vector star lattice */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="1080"
          height="1350"
          viewBox="0 0 1080 1350"
          style={{ position: 'absolute', left: 0, top: 0, width: '1080px', height: '1350px', pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <defs>
            <pattern id={`cardPat${uid}`} width="90" height="90" patternUnits="userSpaceOnUse">
              <rect x="25" y="25" width="40" height="40" fill="none" stroke={patternStroke} strokeWidth="1" />
              <rect
                x="25"
                y="25"
                width="40"
                height="40"
                transform="rotate(45 45 45)"
                fill="none"
                stroke={patternStroke}
                strokeWidth="1"
              />
              <circle cx="0" cy="0" r="2.5" fill={patternStroke} />
            </pattern>
          </defs>
          <rect width="1080" height="1350" fill={`url(#cardPat${uid})`} opacity={patternOpacity} />
        </svg>

        {/* Ornamental frames */}
        <CardVectorOrnaments variant={isIvory ? 'ivory' : 'dark'} />

        {/* Top emblem + date */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
          <div
            style={{
              width: '78px',
              height: '78px',
              borderRadius: '50%',
              border: `1.5px solid ${lineColor}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: lineColor,
              marginBottom: '16px',
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <rect x="10" y="10" width="28" height="28" transform="rotate(0 24 24)" stroke="currentColor" strokeWidth="1.8" />
              <rect x="10" y="10" width="28" height="28" transform="rotate(45 24 24)" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="24" cy="24" r="5" fill="currentColor" />
            </svg>
          </div>
          <p
            style={{
              margin: 0,
              fontFamily: "'Cinzel Variable', Georgia, serif",
              fontSize: '23px',
              fontWeight: 600,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              color: inkGold,
            }}
          >
            13 RAJAB AL-MURAJJAB
          </p>
        </div>

        {/* Main message block — heading anchored at a fixed height; message balanced below */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-start',
            width: '100%',
            flex: 1,
            paddingTop: '58px',
            paddingBottom: '0px',
          }}
        >
          <p
            lang={g.lang}
            dir={g.dir}
            style={{
              margin: 0,
              width: '100%',
              textAlign: 'center',
              color: inkGold,
              fontFamily:
                g.lang === 'ur'
                  ? "'Noto Nastaliq Urdu', serif"
                  : g.lang === 'ar'
                    ? "'Amiri', serif"
                    : "'Cormorant Garamond Variable', Georgia, serif",
              fontStyle: g.lang === 'en' ? 'italic' : 'normal',
              fontWeight: g.lang === 'ar' ? 700 : g.lang === 'en' ? 500 : 400,
              fontSize: g.lang === 'ar' ? '64px' : g.lang === 'ur' ? '38px' : '54px',
              lineHeight: g.lang === 'ar' ? '1.7' : g.lang === 'ur' ? '2.1' : '1.18',
              paddingTop: g.lang === 'ur' ? '12px' : '0px',
              paddingBottom: g.lang === 'ur' ? '12px' : '0px',
            }}
          >
            {g.heading}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '320px',
              marginTop: '10px',
              marginBottom: '20px',
            }}
          >
            <div style={{ flex: 1, height: '1.5px', background: lineColor, opacity: 0.6 }} />
            <div
              style={{
                width: '10px',
                height: '10px',
                marginLeft: '18px',
                marginRight: '18px',
                background: lineColor,
                transform: 'rotate(45deg)',
              }}
            />
            <div style={{ flex: 1, height: '1.5px', background: lineColor, opacity: 0.6 }} />
          </div>

          <div
            style={{
              flex: 1,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
          <p
            lang={g.lang}
            dir={g.dir}
            style={{
              margin: 0,
              width: '100%',
              textAlign: 'center',
              color: inkPrimary,
              fontFamily:
                g.lang === 'ar'
                  ? "'Amiri', serif"
                  : g.lang === 'ur'
                    ? "'Noto Nastaliq Urdu', serif"
                    : "'Cormorant Garamond Variable', Georgia, serif",
              fontWeight: g.lang === 'en' ? 500 : 400,
              fontSize: `${msgSize}px`,
              lineHeight: msgLine,
              paddingTop: g.lang === 'ur' ? '10px' : '0px',
              paddingBottom: g.lang === 'ur' ? '18px' : '0px',
              whiteSpace: 'pre-wrap',
              wordBreak: 'normal',
              overflowWrap: 'break-word',
            }}
          >
            {message}
          </p>
          </div>
        </div>

        {/* Bottom universal colophon */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: "'Cormorant Garamond Variable', Georgia, serif",
              fontStyle: 'italic',
              fontWeight: 500,
              fontSize: '39px',
              lineHeight: '1.25',
              color: isIvory ? '#0b3a2a' : '#f7e6b4',
            }}
          >
            Wiladat-e-Mola Ali (A.S.) <span style={{ color: inkGold }}>Mubarak</span>
          </p>
          <p
            style={{
              margin: '10px 0 0 0',
              fontFamily: "'Cinzel Variable', Georgia, serif",
              fontSize: '15px',
              fontWeight: 600,
              letterSpacing: '0.34em',
              textTransform: 'uppercase',
              color: isIvory ? '#8c6420' : '#cbb47a',
            }}
          >
            Peace · Light · Blessing
          </p>
        </div>
      </div>
    );
  },
);


