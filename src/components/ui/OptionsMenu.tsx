import React, { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MYSTERIES, MYSTERY_ORDER, type MysteryKey } from '../../data/rosaryData';
import { useRosaryStore } from '../../store/useRosaryStore';

gsap.registerPlugin(useGSAP);

/**
 * Botão e menu flutuante artesanal ("Opções") que agrupa:
 * - Escolha dos Mistérios contemplados
 * - Modo de câmera (Foco vs. Terço Inteiro)
 * - Cadência de animação (Stop-Motion vs. Fluido)
 * - Áudio procedural de papel (Som On/Off)
 */
export const OptionsMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const selectId = useId();

  const currentMystery = useRosaryStore((s) => s.currentMystery);
  const cameraMode = useRosaryStore((s) => s.cameraMode);
  const stopMotion = useRosaryStore((s) => s.stopMotion);
  const soundEnabled = useRosaryStore((s) => s.soundEnabled);

  const selectMystery = useRosaryStore((s) => s.selectMystery);
  const toggleCameraMode = useRosaryStore((s) => s.toggleCameraMode);
  const toggleStopMotion = useRosaryStore((s) => s.toggleStopMotion);
  const toggleSound = useRosaryStore((s) => s.toggleSound);

  // Fecha o menu ao clicar/tocar fora ou pressionar Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Animação suave de abertura do cartão de opções em papel
  useGSAP(
    () => {
      if (!isOpen || !panelRef.current) return;
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, y: -8, scale: 0.96, rotation: 1.2 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotation: 0.4,
          duration: 0.24,
          ease: 'back.out(1.8)'
        }
      );
    },
    { dependencies: [isOpen] }
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-haspopup="dialog"
        title="Abrir opções de Mistérios, Câmera, Animação e Som"
        className={`paper-chip cursor-pointer px-2.5 py-1.5 sm:px-3 sm:py-[7px] ${
          isOpen ? 'ring-2 ring-ochre/70 bg-paper-edge' : ''
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          className="w-3.5 h-3.5 text-navy-deep shrink-0"
        >
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
          <circle cx="7" cy="5.5" r="1.8" fill="#f4ebd8" />
          <circle cx="13" cy="10" r="1.8" fill="#f4ebd8" />
          <circle cx="8.5" cy="14.5" r="1.8" fill="#f4ebd8" />
        </svg>
        <span>Opções</span>
      </button>

      {isOpen && (
        <div
          id={menuId}
          ref={panelRef}
          role="dialog"
          aria-label="Opções do Santo Terço"
          className="paper-card absolute right-0 top-full mt-2 z-30 w-[min(286px,calc(100vw-24px))] p-3.5 origin-top-right"
        >
          <div className="brass-pin top-2 left-2" aria-hidden="true" />
          <div className="brass-pin top-2 right-2" aria-hidden="true" />

          <div className="flex items-center justify-between px-1 mb-2.5 pb-1.5 border-b border-dashed border-ink-soft/30">
            <span className="font-serif text-lg font-bold leading-none text-navy-deep">
              Opções do Terço
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Fechar menu de opções"
              className="w-6 h-6 rounded-full grid place-items-center text-xs font-extrabold text-ink-soft hover:text-navy-deep hover:bg-navy-mid/10 transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Seletor de Mistérios */}
          <div className="mb-3">
            <label
              htmlFor={selectId}
              className="block text-[0.72rem] font-extrabold uppercase tracking-wider text-ink-soft mb-1"
            >
              Mistérios Contemplados
            </label>
            <select
              id={selectId}
              value={currentMystery}
              onChange={(e) => selectMystery(e.target.value as MysteryKey)}
              className="paper-select w-full appearance-none bg-[#fffaf0]/90 hover:bg-[#fffbf2] focus:bg-[#fffbf2] focus:outline-none border-[1.5px] border-ink-soft/40 focus:border-ochre-deep rounded-[5px] py-1.5 pl-2.5 pr-7 text-[0.82rem] font-bold text-ink cursor-pointer transition-colors"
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

          {/* Botões de Alternância: Foco, Stop-Motion e Som */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={toggleCameraMode}
              aria-pressed={cameraMode === 'focus'}
              title="Alternar entre Foco na etapa e Visão Geral (Tecla V)"
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] bg-[#fffaf0]/75 hover:bg-[#fffcf5] border border-ink-soft/25 text-left transition-colors cursor-pointer"
            >
              <span className="text-[0.8rem] font-bold text-ink">Enquadramento</span>
              <span className="inline-flex items-center gap-1.5 text-[0.76rem] font-extrabold text-navy-deep">
                <span
                  className={`w-2 h-2 rounded-full transition-colors ${
                    cameraMode === 'focus'
                      ? 'bg-terracotta ring-2 ring-terracotta/25'
                      : 'bg-ink-soft/40'
                  }`}
                />
                {cameraMode === 'focus' ? 'Foco' : 'Terço Inteiro'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleStopMotion}
              aria-pressed={stopMotion}
              title="Alternar cadência Stop-Motion artesanal (Tecla M)"
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] bg-[#fffaf0]/75 hover:bg-[#fffcf5] border border-ink-soft/25 text-left transition-colors cursor-pointer"
            >
              <span className="text-[0.8rem] font-bold text-ink">Animação</span>
              <span className="inline-flex items-center gap-1.5 text-[0.76rem] font-extrabold text-navy-deep">
                <span
                  className={`w-2 h-2 rounded-full transition-colors ${
                    stopMotion ? 'bg-terracotta ring-2 ring-terracotta/25' : 'bg-ink-soft/40'
                  }`}
                />
                {stopMotion ? 'Stop-Motion' : 'Fluido'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              title="Ativar ou desativar som suave de papel"
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[5px] bg-[#fffaf0]/75 hover:bg-[#fffcf5] border border-ink-soft/25 text-left transition-colors cursor-pointer"
            >
              <span className="text-[0.8rem] font-bold text-ink">Som de Papel</span>
              <span className="inline-flex items-center gap-1.5 text-[0.76rem] font-extrabold text-navy-deep">
                <span
                  className={`w-2 h-2 rounded-full transition-colors ${
                    soundEnabled ? 'bg-terracotta ring-2 ring-terracotta/25' : 'bg-ink-soft/40'
                  }`}
                />
                {soundEnabled ? 'Ligado' : 'Desligado'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
