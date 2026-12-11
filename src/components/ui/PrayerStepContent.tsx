import React from 'react';
import type { MysteryItem, PrayerStep, TitledPrayerBlock } from '../../data/rosaryData';

export type DecadeTab = 'prayer' | 'contemplation';

interface MysteryRichDetailsProps {
  mystery: MysteryItem;
}

/**
 * Bloco completo de meditação de um Mistério (Graça a pedir, Passagem Bíblica
 * com referências, O que aconteceu e O que contemplar).
 */
const MysteryRichDetails: React.FC<MysteryRichDetailsProps> = ({ mystery }) => {
  return (
    <div className="space-y-2.5">
      {/* Graça a pedir */}
      <div
        data-gsap="prayer-text"
        className="rounded-[5px] bg-ochre/15 border border-ochre-deep/30 px-2.5 py-1.5"
      >
        <span className="block text-[0.68rem] font-extrabold uppercase tracking-wider text-ochre-deep">
          Graça a pedir
        </span>
        <p className="text-[0.83rem] font-bold leading-snug text-navy-deep">{mystery.grace}</p>
      </div>

      {/* Passagem Bíblica */}
      <div
        data-gsap="prayer-text"
        className="rounded-r-[5px] border-l-[3px] border-terracotta bg-[#fffaf0]/75 pl-2.5 pr-2 py-1.5"
      >
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <span className="text-[0.68rem] font-extrabold uppercase tracking-wider text-terracotta">
            Passagem Bíblica
          </span>
          <span className="text-[0.7rem] font-extrabold text-ink-soft">
            {mystery.referenceLabel}
          </span>
        </div>
        <p className="font-serif text-[0.95rem] italic leading-[1.42] text-ink">
          {mystery.biblicalPassage.text}
        </p>
      </div>

      {/* O que aconteceu */}
      <div data-gsap="prayer-text">
        <h3 className="text-[0.7rem] font-extrabold uppercase tracking-wider text-navy-mid mb-0.5">
          O que aconteceu
        </h3>
        <p className="text-[0.85rem] leading-[1.5] text-ink">{mystery.whatHappened}</p>
      </div>

      {/* O que contemplar */}
      <div data-gsap="prayer-text">
        <h3 className="text-[0.7rem] font-extrabold uppercase tracking-wider text-navy-mid mb-0.5">
          O que contemplar
        </h3>
        <p className="text-[0.85rem] leading-[1.5] text-ink">{mystery.contemplation}</p>
      </div>
    </div>
  );
};

interface PrayerBlocksListProps {
  prayers: TitledPrayerBlock[];
  alwaysShowHeading?: boolean;
}

const PrayerBlocksList: React.FC<PrayerBlocksListProps> = ({
  prayers,
  alwaysShowHeading = false
}) => {
  if (prayers.length === 0) return null;
  const showHeading = alwaysShowHeading || prayers.length > 1;

  return (
    <div className="space-y-2.5">
      {prayers.map((block, idx) => (
        <div
          key={`${block.title}-${idx}`}
          data-gsap="prayer-text"
          className={idx > 0 ? 'pt-2 border-t border-dashed border-ink-soft/30' : ''}
        >
          {showHeading && (
            <h3 className="text-[0.71rem] font-extrabold uppercase tracking-wider text-terracotta mb-0.5">
              {block.title}
            </h3>
          )}
          <p className="text-[0.87rem] md:text-[0.9rem] leading-[1.52] text-ink">{block.text}</p>
        </div>
      ))}
    </div>
  );
};

export interface PrayerStepContentProps {
  step: PrayerStep;
  activeTab: DecadeTab;
}

/**
 * Renderiza o corpo textual e meditativo da etapa litúrgica atual dentro do cartão de papel.
 */
export const PrayerStepContent: React.FC<PrayerStepContentProps> = ({ step, activeTab }) => {
  const { mystery } = step;

  // 1. Anúncio do Mistério + Pai-Nosso (contas grandes das 5 dezenas)
  if (step.isMysteryAnnouncement && mystery) {
    return (
      <div className="space-y-3">
        <MysteryRichDetails mystery={mystery} />
        {step.prayers.length > 0 && (
          <div className="pt-2.5 border-t-2 border-dashed border-ink-soft/30">
            <PrayerBlocksList prayers={step.prayers} alwaysShowHeading />
          </div>
        )}
      </div>
    );
  }

  // 2. Entremeio na entrada da 1ª Dezena
  if (step.pieceId === 'centerpiece' && mystery) {
    return (
      <div className="space-y-2.5">
        {step.paragraphs.map((paragraph, idx) => (
          <p key={idx} data-gsap="prayer-text" className="text-[0.86rem] leading-[1.5] text-ink">
            {paragraph}
          </p>
        ))}

        <div
          data-gsap="prayer-text"
          className="rounded-[5px] bg-ochre/15 border border-ochre-deep/30 px-2.5 py-1.5"
        >
          <span className="block text-[0.68rem] font-extrabold uppercase tracking-wider text-ochre-deep">
            Graça do 1º Mistério
          </span>
          <p className="text-[0.83rem] font-bold leading-snug text-navy-deep">{mystery.grace}</p>
        </div>

        <div data-gsap="prayer-text">
          <h3 className="text-[0.7rem] font-extrabold uppercase tracking-wider text-navy-mid mb-0.5">
            Em contemplação
          </h3>
          <p className="text-[0.84rem] leading-[1.48] text-ink">{mystery.contemplation}</p>
        </div>

        {step.extraNote && (
          <p
            data-gsap="prayer-text"
            className="text-[0.8rem] text-ink-soft pt-1.5 border-t border-dashed border-ink-soft/30"
          >
            {step.extraNote}
          </p>
        )}
      </div>
    );
  }

  // 3. As 10 Ave-Marias de cada dezena (alterna entre Oração vocal e Contemplação completa)
  if (step.beadInDecade !== null && step.beadInDecade >= 1 && mystery) {
    if (activeTab === 'contemplation') {
      return <MysteryRichDetails mystery={mystery} />;
    }

    return (
      <div className="space-y-2.5">
        <div
          data-gsap="prayer-text"
          className="rounded-[5px] bg-ochre/12 border border-ochre-deep/25 px-2.5 py-1.5"
        >
          <span className="text-[0.68rem] font-extrabold uppercase tracking-wider text-ochre-deep">
            Graça:{' '}
          </span>
          <span className="text-[0.8rem] font-semibold text-navy-deep">{mystery.grace}</span>
        </div>

        <PrayerBlocksList prayers={step.prayers} />
      </div>
    );
  }

  // 4. Abertura (Cruz), Introdução (Pendente) e Encerramento (Salve Rainha)
  return (
    <div className="space-y-2.5">
      <PrayerBlocksList prayers={step.prayers} />

      {step.paragraphs.map((paragraph, idx) => (
        <p key={idx} data-gsap="prayer-text" className="text-[0.87rem] leading-[1.52] text-ink">
          {paragraph}
        </p>
      ))}

      {step.extraNote && (
        <p
          data-gsap="prayer-text"
          className="text-[0.81rem] text-ink-soft pt-1.5 border-t border-dashed border-ink-soft/30"
        >
          {step.extraNote}
        </p>
      )}
    </div>
  );
};
