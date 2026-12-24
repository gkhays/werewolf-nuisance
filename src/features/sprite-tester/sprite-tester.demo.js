export function createDemoSpriteFrames() {
  const demo = [];
  const squashFrames = [
    { ox: 0, oy: 0, w: 10, h: 8 },
    { ox: -1, oy: 1, w: 12, h: 7 },
    { ox: -1, oy: -2, w: 10, h: 10 },
    { ox: 0, oy: -4, w: 9, h: 9 },
    { ox: 0, oy: -2, w: 10, h: 9 },
    { ox: -1, oy: 2, w: 12, h: 6 },
  ];

  squashFrames.forEach((p) => {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const g = canvas.getContext('2d');
    const x = Math.round((16 - p.w) / 2) + p.ox;
    const y = 14 - p.h + p.oy;

    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(4, 14, 8, 1);

    g.fillStyle = '#1b3b2b';
    g.fillRect(x, y + 1, p.w, p.h - 1);
    g.fillRect(x + 1, y, p.w - 2, p.h);

    g.fillStyle = '#4ad66d';
    g.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);

    g.fillStyle = '#a3f7b5';
    g.fillRect(x + 2, y + 2, 2, 2);

    g.fillStyle = '#101820';
    g.fillRect(x + 3, y + p.h - 4, 1, 2);
    g.fillRect(x + p.w - 4, y + p.h - 4, 1, 2);

    demo.push(canvas);
  });

  return demo;
}
