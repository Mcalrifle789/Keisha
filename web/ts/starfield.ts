// Animated galaxy starfield rendered on a full-window canvas behind the UI.
interface Star { x: number; y: number; z: number; r: number; tw: number; }

const canvas = document.getElementById('starfield') as HTMLCanvasElement | null;

const state = {
  enabled: true,
  mode: 'stars' as 'stars' | 'drift' | 'off',
  opacity: 0.7,
};

// Exposed so app.ts can drive the Background panel controls.
(window as any).keishaStarfield = {
  setEnabled: (v: boolean) => { state.enabled = v; },
  setMode: (m: 'stars' | 'drift' | 'off') => { state.mode = m; },
  setOpacity: (v: number) => { state.opacity = Math.max(0, Math.min(1, v)); },
};

if (canvas) {
  const ctx = canvas.getContext('2d')!;
  let stars: Star[] = [];
  let w = 0, h = 0;

  function accent(): string {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c026d3';
  }

  function resize(): void {
    w = canvas!.width = window.innerWidth;
    h = canvas!.height = window.innerHeight;
    const count = Math.floor((w * h) / 6000);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random(),
      r: Math.random() * 1.4 + 0.2,
      tw: Math.random() * Math.PI * 2,
    }));
  }

  function frame(): void {
    ctx.clearRect(0, 0, w, h);
    if (state.enabled && state.mode !== 'off') {
      const color = accent();
      for (const s of stars) {
        s.tw += 0.02;
        const flicker = state.mode === 'stars' ? (Math.sin(s.tw) * 0.4 + 0.6) : 0.7;
        if (state.mode === 'drift') {
          s.x += s.z * 0.15;
          if (s.x > w) s.x = 0;
        }
        ctx.globalAlpha = flicker * state.opacity * (0.4 + s.z * 0.6);
        ctx.fillStyle = s.z > 0.7 ? color : '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  frame();
}

export {};
