import React from 'react';
import { useRosaryStore } from '../../store/useRosaryStore';

/**
 * Etiqueta flutuante em estilo recorte de papel ao passar o cursor sobre peças 3D no desktop.
 */
export const HoverTooltip: React.FC = () => {
  const hoveredPiece = useRosaryStore((s) => s.hoveredPiece);

  if (!hoveredPiece) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        left: `${hoveredPiece.clientX}px`,
        top: `${hoveredPiece.clientY}px`
      }}
      className="hidden md:block fixed z-30 pointer-events-none px-2.5 py-1.5 rounded-[5px_7px_6px_6px] border-[1.5px] border-paper-edge bg-gradient-to-br from-[#f8f1e2] to-[#eadac0] text-navy-deep text-xs font-bold shadow-[0_6px_16px_rgba(6,12,22,0.48)] whitespace-nowrap translate-x-3.5 -translate-y-7 -rotate-1"
    >
      {hoveredPiece.label}
    </div>
  );
};
