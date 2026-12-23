import { GeometricLattice, Star8 } from './geometry/Geometry';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import './Story.css';

const FACTS = [
  {
    title: '13 RAJAB',
    arabic: 'رَجَب',
    text: 'The thirteenth day of Rajab — the seventh month of the Islamic calendar and one of its four sacred months.',
  },
  {
    title: 'THE HOLY KAABA',
    arabic: 'الْكَعْبَة',
    text: 'Revered tradition across generations holds that his birth took place within the sacred walls of the Kaaba.',
  },
  {
    title: 'BANU HASHIM',
    arabic: 'بَنُو هَاشِم',
    text: 'Son of Abu Talib and Fatimah bint Asad; cousin and son-in-law of Prophet Muhammad (S.A.W.).',
  },
];

export function Story() {
  return (
    <section id="story" className="section story-section" aria-labelledby="story-title">
      <div className="story__texture" aria-hidden="true" />
      <div className="story__lattice-wrap" aria-hidden="true">
        <GeometricLattice size={96} opacity={0.07} />
      </div>

      <div className="container story__container">
        <SectionHeading
          kicker="The Occasion"
          arabicKicker="ذِكْرَى الْوِلَادَة"
          title={
            <span id="story-title">
              A Light Born in the <em>Sacred House</em>
            </span>
          }
        />

        <Reveal variant="blur" className="story__manuscript-wrap">
          <article className="story__manuscript">
            <div className="story__manuscript-glow" aria-hidden="true" />
            <div className="story__basmala-wrap">
              <span className="story__orn-line" aria-hidden="true" />
              <p className="story__arabic arabic-text" lang="ar" dir="rtl">
                سَلَامٌ عَلَى نُورِ الْهُدَى
              </p>
              <span className="story__orn-line" aria-hidden="true" />
            </div>

            <p className="story__prose story__prose--lead">
              On the thirteenth of Rajab al-Murajjab, hearts turn with love toward the remembrance of{' '}
              <strong>Imam Ali ibn Abi Talib (A.S.)</strong> — the son of Abu Talib and Fatimah bint Asad, cousin and
              son-in-law of Prophet Muhammad (S.A.W.).
            </p>
            <p className="story__prose">
              Beloved tradition remembers his arrival as a mercy within the Holy Kaaba in Makkah: that the walls of the
              Sacred House opened to shelter Fatimah bint Asad, and she emerged carrying the child of light. Raised in
              nearness to the Prophet Muhammad (S.A.W.), his life became a mirror of knowledge, courage, justice, and
              generosity.
            </p>

            <ul className="story__facts">
              {FACTS.map((fact, i) => (
                <li className="story__fact" key={fact.title}>
                  <Reveal delay={i * 120} variant="up" className="story__fact-inner">
                    <div className="story__fact-top">
                      <span className="story__fact-ar arabic-text" lang="ar" dir="rtl">
                        {fact.arabic}
                      </span>
                      <Star8 size={26} className="story__fact-star" />
                    </div>
                    <h3 className="story__fact-title">{fact.title}</h3>
                    <p className="story__fact-text">{fact.text}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
