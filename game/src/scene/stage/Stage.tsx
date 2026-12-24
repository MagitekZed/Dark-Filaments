// scene/stage/Stage.tsx — the canvas, and React Three Fiber's root in it. It does what the
// library's <Canvas> does for this game, with the elements in elements.ts only.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot, extend, type ReconcilerRoot, type RootState } from '@react-three/fiber';
import { ELEMENTS } from './elements';

extend(ELEMENTS);

interface StageProps {
  /** For the first frame. After that each tier brings its own (TierLayer). */
  camera: { position: [number, number, number]; fov: number };
  children: ReactNode;
}

export function Stage({ camera, children }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<ReconcilerRoot<HTMLCanvasElement>>(null);

  // It begins with the first size reported, not before: in development React mounts all of
  // this twice, and a root of the first time would take the canvas with it.
  const [size, setSize] = useState<RootState['size'] | null>(null);
  useLayoutEffect(() => {
    const box = canvas.current!.parentElement!;
    const watch = new ResizeObserver(() => {
      const { width, height, top, left } = box.getBoundingClientRect();
      if (width > 0 && height > 0) setSize({ width, height, top, left });
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // Every time, because the children are new every time.
  useLayoutEffect(() => {
    if (!size) return;
    root.current ??= createRoot(canvas.current!);
    // LayerPass smooths the edges; the canvas only gets the finished picture. No logarithmic
    // depth buffer (CosmicCanvas.tsx).
    void root.current.configure({ size, camera, dpr: [1, 2], gl: { antialias: false } });
    root.current.render(children);
  });

  useEffect(
    () => () => {
      root.current?.unmount();
      root.current = null;
    },
    [],
  );

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <canvas ref={canvas} style={{ display: 'block' }} />
    </div>
  );
}
