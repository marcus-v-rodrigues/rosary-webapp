import React, { Suspense } from 'react';
import { RosaryScene } from './components/canvas/RosaryScene';
import { RosaryOverlay } from './components/ui/RosaryOverlay';
import { usePrayerFeedback } from './hooks/usePrayerFeedback';

/**
 * Componente raiz da aplicação **Terço de Papel**.
 *
 * @remarks
 * Sobrepõe a interface 2D (`<RosaryOverlay />`) sobre a cena WebGL (`<RosaryScene />`)
 * e inicializa o orquestrador de feedback sensorial híbrido (`usePrayerFeedback`).
 */
export const App: React.FC = () => {
  usePrayerFeedback();

  return (
    <div className="relative w-full h-full bg-navy-deep overflow-hidden">
      <Suspense
        fallback={
          <div className="fixed inset-0 z-50 grid place-items-center bg-navy-deep/95">
            <div className="paper-card px-6 py-4 font-serif text-xl font-semibold text-navy-deep">
              Recortando e montando o terço de papel…
            </div>
          </div>
        }
      >
        <RosaryScene />
      </Suspense>

      <RosaryOverlay />
    </div>
  );
};

export default App;
