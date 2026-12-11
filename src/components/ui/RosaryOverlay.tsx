import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  MYSTERIES,
  MYSTERY_ORDER,
  type MysteryKey,
  type PieceKind
} from '../../data/rosaryData';
import { useRosaryStore } from '../../store/useRosaryStore';
import { HoverTooltip } from './HoverTooltip';

gsap.registerPlugin(useGSAP);

const STAGE_BADGE_CLASSES: Record<PieceKind, string> = {
  cross: 'bg-terracotta-cross',
  large: 'bg-ochre-deep',
  small: 'bg-sage',
  centerpiece: 'bg-navy-mid'
};

/**
 * Interface 2D sobreposta ao Canvas (`pointer-events-none` no container raiz
 * e `pointer-events-auto` apenas nos cartões e botões interativos).
 *
 * Usa `useGSAP` para animar as transições de entrada dos textos litúrgicos,
 * pulsos de feedback ao avançar contas e o recolhimento do cartão de papel.
 */
export const RosaryOverlay: React.FC = () => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const prayerPanelRef = useRef<HTMLElement>(null);
  const prayerBodyRef = useRef<HTMLDivElement>(null);
  const progressPillRef = useRef<HTMLSpanElement>(null);
  const stageBadgeRef = useRef<HTMLSpanElement>(null);

  const currentBeadIndex = useRosaryStore((s) => s.currentBeadIndex);
  const currentMystery = useRosaryStore((s) => s.currentMystery);
  const isCompleted = useRosaryStore((s) => s.isCompleted);
  const steps = useRosaryStore((s) => s.steps);
  const cameraMode = useRosaryStore((s) => s.cameraMode);
  const stopMotion = useRosaryStore((s) => s.stopMotion);
  const soundEnabled = useRosaryStore((s) => s.soundEnabled);
  const isCardCollapsed = useRosaryStore((s) => s.isCardCollapsed);

  const nextBead = useRosaryStore((s) => s.nextBead);
  const prevBead = useRosaryStore((s) => s.prevBead);
  const selectMystery = useRosaryStore((s) => s.selectMystery);
  const resetRosary = useRosaryStore((s) => s.resetRosary);
  const goToBead = useRosaryStore((s) => s.goToBead);
  const toggleCameraMode = useRosaryStore((s) => s.toggleCameraMode);
  const toggleStopMotion = useRosaryStore((s) => s.toggleStopMotion);
  const toggleSound = useRosaryStore((s) => s.toggleSound);
  const toggleCard = useRosaryStore((s) => s.toggleCard);

  const step = steps[currentBeadIndex] ?? steps[0];
  const progressPct = ((currentBeadIndex + 1) / steps.length) * 100;
  const mysteryInfo = MYSTERIES[currentMystery];

  // Atalhos de teclado na Web
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'SELECT' || target.tagName === 'INPUT')) return;

      if (e.code === 'ArrowRight' || e.code === 'Space') {
        e.preventDefault();
        nextBead();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        prevBead();
      } else if (e.key === 'v' || e.key === 'V') {
        toggleCameraMode();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleStopMotion();
      } else if (e.key === 'h' || e.key === 'H') {
        toggleCard();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextBead, prevBead, toggleCameraMode, toggleStopMotion, toggleCard]);

  // Volta o scroll do texto da oração para o topo ao mudar de etapa
  useEffect(() => {
    if (prayerBodyRef.current) {
      prayerBodyRef.current.scrollTop = 0;
    }
  }, [currentBeadIndex, currentMystery]);

  // Transição animada com GSAP nos textos da oração e indicadores ao avançar contas
  useGSAP(
    () => {
      if (stageBadgeRef.current) {
        gsap.fromTo(
          stageBadgeRef.current,
          { scale: 0.86, y: -3 },
          { scale: 1, y: 0, duration: 0.36, ease: 'back.out(2.2)' }
        );
      }

      if (progressPillRef.current) {
        gsap.fromTo(
          progressPillRef.current,
          { scale: 1.14 },
          { scale: 1, duration: 0.34, ease: 'back.out(2)' }
        );
      }

      gsap.fromTo(
        '[data-gsap="prayer-text"]',
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform'
        }
      );
    },
    {
      scope: overlayRef,
      dependencies: [currentBeadIndex, currentMystery, isCompleted]
    }
  );

  // Animação GSAP para recolher ou exibir o cartão de oração
  useGSAP(
    () => {
      if (!prayerPanelRef.current) return;
      gsap.to(prayerPanelRef.current, {
        y: isCardCollapsed ? '115%' : '0%',
        autoAlpha: isCardCollapsed ? 0 : 1,
        rotation: isCardCollapsed ? 2.2 : 0,
        duration: 0.42,
        ease: isCardCollapsed ? 'power2.in' : 'back.out(1.35)'
      });
    },
    { dependencies: [isCardCollapsed] }
  );

  const isLastStep = currentBeadIndex === steps.length - 1;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between px-3 md:px-5 safe-top safe-bottom"
    >
      <HoverTooltip />

      {/* Barra Superior: Cartão de Título/Mistério + Chips de Controle */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2.5">
        {/* Cabeçalho Superior Esquerdo: Título, Seletor de Mistérios e Progresso */}
        <header className="pointer-events-auto w-full md:w-auto">
          <div className="paper-card px-4 py-3 md:px-[18px] md:py-[14px] md:min-w-[280px] -rotate-[0.5deg]">
            <div className="brass-pin top-2 left-2" aria-hidden="true" />
            <div className="brass-pin top-2 right-2" aria-hidden="true" />

            <div className="flex items-baseline justify-between gap-3 px-1.5 mb-2">
              <div>
                <h1 className="font-serif text-2xl md:text-[1.6rem] font-bold leading-none text-navy-deep">
                  Santo Terço
                </h1>
                <p className="text-[0.7rem] font-bold text-ink-soft mt-0.5">
                  {mysteryInfo.days}
                </p>
              </div>
              <span
                ref={progressPillRef}
                className="text-xs font-extrabold text-paper-cream bg-navy-mid px-2.5 py-0.5 rounded-full shadow-sm"
              >
                {isCompleted ? 'Concluído ✓' : `${currentBeadIndex + 1} / ${steps.length}`}
              </span>
            </div>

            <div className="mb-2.5">
              <label htmlFor="mystery-select" className="sr-only">
                Mistérios do Terço
              </label>
              <select
                id="mystery-select"
                value={currentMystery}
                onChange={(e) => selectMystery(e.target.value as MysteryKey)}
                title="Escolher conjunto de Mistérios"
                className="paper-select w-full appearance-none bg-[#fffaf0]/80 hover:bg-[#fffbf2] focus:bg-[#fffbf2] focus:outline-none border-[1.5px] border-ink-soft/35 focus:border-ochre-deep rounded-[5px] py-1.5 pl-2.5 pr-7 text-[0.83rem] font-bold text-ink cursor-pointer transition-colors"
              >
                {MYSTERY_ORDER.map((key) => {
                  const m = MYSTERIES[key];
                  return (
                    <option key={key} value={key}>
                      {m.name} ({m.shortDays})
                    </option>
                  );
                })}
              </select>
            </div>

            <div
              className="h-1.5 w-full bg-navy-mid/15 rounded-full overflow-hidden"
              aria-hidden="true"
            >
              <div
                style={{ width: `${isCompleted ? 100 : progressPct.toFixed(1)}%` }}
                className="h-full bg-gradient-to-r from-terracotta to-ochre rounded-full transition-[width] duration-300 ease-out"
              />
            </div>
          </div>
        </header>

        {/* Controles Superiores Direitos (responsivos tanto no Desktop quanto no Mobile Capacitor) */}
        <aside className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={toggleCameraMode}
            className="paper-chip cursor-pointer"
            title="Alternar entre Foco na etapa e Visão Geral (Tecla V)"
          >
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                cameraMode === 'focus'
                  ? 'bg-terracotta ring-2 ring-terracotta/25'
                  : 'bg-ink-soft/35'
              }`}
            />
            <span>{cameraMode === 'focus' ? 'Foco' : 'Terço Inteiro'}</span>
          </button>

          <button
            type="button"
            onClick={toggleStopMotion}
            className="paper-chip cursor-pointer"
            title="Alternar cadência Stop-Motion artesanal (Tecla M)"
          >
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                stopMotion ? 'bg-terracotta ring-2 ring-terracotta/25' : 'bg-ink-soft/35'
              }`}
            />
            <span>{stopMotion ? 'Stop-Motion' : 'Fluido'}</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="paper-chip cursor-pointer"
            title="Ativar ou desativar som suave de papel"
          >
            <span
              className={`w-2 h-2 rounded-full transition-colors ${
                soundEnabled ? 'bg-terracotta ring-2 ring-terracotta/25' : 'bg-ink-soft/35'
              }`}
            />
            <span>{soundEnabled ? 'Som: On' : 'Som: Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCard}
            className="paper-chip cursor-pointer"
            title="Mostrar ou recolher painel da oração (Tecla H)"
          >
            <span>{isCardCollapsed ? 'Mostrar Oração' : 'Ocultar Oração'}</span>
          </button>
        </aside>
      </div>

      {/* Painel Inferior Direito (Desktop) / Inferior Central (Mobile): Cartão da Oração Atual */}
      <div className="flex justify-end items-end">
        <main
          ref={prayerPanelRef}
          className={`w-full md:w-[396px] ${
            isCardCollapsed ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <article className="paper-card pt-5 px-4 pb-3.5 md:px-5 md:pb-4 rotate-[0.4deg]">
            <div className="paper-tape" aria-hidden="true" />

            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                ref={stageBadgeRef}
                className={`inline-block px-2.5 py-0.5 rounded-[4px_7px_5px_6px] text-[0.72rem] font-extrabold tracking-wider uppercase text-paper-cream shadow-sm ${
                  isCompleted ? 'bg-ochre-deep' : STAGE_BADGE_CLASSES[step.stageType]
                }`}
              >
                {isCompleted ? 'Terço Concluído' : step.badge}
              </span>
              <span className="text-xs font-bold text-ink-soft">{step.sectionLabel}</span>
            </div>

            {isCompleted ? (
              <div className="py-2">
                <h2
                  data-gsap="prayer-text"
                  className="font-serif text-2xl font-bold leading-tight text-navy-deep mb-1"
                >
                  Louvado seja Nosso Senhor Jesus Cristo!
                </h2>
                <p
                  data-gsap="prayer-text"
                  className="font-serif text-base italic font-semibold text-terracotta mb-2.5"
                >
                  {mysteryInfo.name} rezados com devoção
                </p>
                <p data-gsap="prayer-text" className="text-sm leading-relaxed text-ink mb-3">
                  Você concluiu todas as etapas do Santo Terço. Que Nossa Senhora interceda por suas
                  intenções e traga paz ao seu coração.
                </p>
              </div>
            ) : (
              <>
                <h2
                  data-gsap="prayer-text"
                  className="font-serif text-[1.48rem] md:text-[1.58rem] font-bold leading-[1.15] text-navy-deep mb-1"
                >
                  {step.title}
                </h2>

                {step.subtitle && (
                  <p
                    data-gsap="prayer-text"
                    className="font-serif text-[1.02rem] italic font-semibold text-terracotta mb-2"
                  >
                    {step.subtitle}
                  </p>
                )}

                <div
                  ref={prayerBodyRef}
                  className="prayer-scroll text-[0.88rem] md:text-[0.9rem] leading-[1.52] text-ink max-h-[116px] md:max-h-[158px] overflow-y-auto pr-1.5 mt-1.5 mb-3 select-text space-y-2"
                >
                  {step.paragraphs.map((paragraph, idx) => (
                    <p key={idx} data-gsap="prayer-text">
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

                {/* Tira interativa das 10 Ave-Marias da dezena atual */}
                {step.decade !== null && step.beadInDecade !== null && (
                  <div
                    aria-label={`Progresso da ${step.decade}ª dezena`}
                    className="flex items-center justify-between gap-1 px-2.5 py-1.5 mb-3 bg-navy-mid/10 rounded-md"
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((beadNum) => {
                      const targetId = `decade-${step.decade}-bead-${beadNum}`;
                      const targetIdx = steps.findIndex((s) => s.pieceId === targetId);
                      const isCurrent = step.beadInDecade === beadNum;
                      const isDone = targetIdx !== -1 && targetIdx < currentBeadIndex;

                      return (
                        <button
                          key={beadNum}
                          type="button"
                          onClick={() => {
                            if (targetIdx !== -1) goToBead(targetIdx);
                          }}
                          title={`${step.decade}ª Dezena • ${beadNum}ª Ave-Maria`}
                          aria-label={`${step.decade}ª Dezena • ${beadNum}ª Ave-Maria`}
                          className={`w-3.5 h-3.5 rounded-full border-[1.5px] border-paper-edge transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-terracotta scale-[1.32] ring-[3px] ring-ochre/45 shadow-md'
                              : isDone
                                ? 'bg-ochre shadow-sm hover:scale-110'
                                : 'bg-[#d7ccb7] shadow-sm hover:scale-110'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* Botões de navegação */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevBead}
                disabled={currentBeadIndex === 0 && !isCompleted}
                title="Etapa anterior (Seta Esquerda)"
                className="flex-1 border-2 border-paper-edge rounded-[6px_8px_6px_7px] py-2 px-3 text-[0.86rem] font-bold bg-gradient-to-br from-[#f8f1e2] to-[#e5d4b5] text-ink shadow-[0_4px_10px_rgba(15,20,30,0.26)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0 transition-transform cursor-pointer"
              >
                ← Anterior
              </button>

              <button
                type="button"
                onClick={nextBead}
                title="Próxima etapa (Espaço ou Seta Direita)"
                className="flex-[1.3] border-2 border-paper-edge rounded-[6px_8px_6px_7px] py-2 px-3.5 text-[0.88rem] font-bold bg-gradient-to-br from-terracotta-bright to-terracotta text-[#fffaf0] shadow-[0_4px_10px_rgba(15,20,30,0.28)] hover:-translate-y-0.5 active:translate-y-0 transition-transform cursor-pointer"
              >
                {isCompleted
                  ? 'Recomeçar Terço ↺'
                  : isLastStep
                    ? 'Concluir Terço ✓'
                    : 'Próxima →'}
              </button>

              <button
                type="button"
                onClick={resetRosary}
                title="Recomeçar o Terço desde a Cruz"
                aria-label="Recomeçar o Terço"
                className="w-10 border-2 border-paper-edge rounded-[6px_8px_6px_7px] py-2 text-base font-bold bg-gradient-to-br from-[#f8f1e2] to-[#e5d4b5] text-navy-deep shadow-[0_4px_10px_rgba(15,20,30,0.26)] hover:-translate-y-0.5 active:translate-y-0 transition-transform cursor-pointer"
              >
                ↺
              </button>
            </div>

            <p className="hidden md:block mt-2.5 text-[0.71rem] text-ink-soft text-center">
              Toque em qualquer conta, cruz ou entremeio •{' '}
              <kbd className="px-1.5 py-0.5 text-[0.68rem] font-bold bg-[#fffcf4]/80 border border-ink-soft/35 rounded">
                Espaço
              </kbd>{' '}
              avança •{' '}
              <kbd className="px-1.5 py-0.5 text-[0.68rem] font-bold bg-[#fffcf4]/80 border border-ink-soft/35 rounded">
                V
              </kbd>{' '}
              câmera
            </p>
          </article>
        </main>
      </div>
    </div>
  );
};
