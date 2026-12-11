let gestureActive = false;
let lastGestureEndMs = -1000;

/**
 * Registra quando o usuário está executando um gesto de arraste (pan) ou pinça (zoom)
 * no Canvas 3D, evitando cliques acidentais em contas ao soltar o dedo/mouse.
 */
export function setCanvasGestureDragging(active: boolean): void {
  if (gestureActive && !active) {
    lastGestureEndMs = performance.now();
  }
  gestureActive = active;
}

/**
 * Retorna `true` se um gesto de pan/pinça estiver ativo ou acabou de encerrar,
 * devendo suprimir a seleção acidental de uma peça no `onClick`.
 */
export function shouldSuppressBeadClick(): boolean {
  return gestureActive || performance.now() - lastGestureEndMs < 120;
}
