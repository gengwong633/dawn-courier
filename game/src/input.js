// Keyboard and mouse, folded into one small input snapshot each frame.
// W/S throttle, arrows or mouse steer, Space drops the mail, M mutes, C camera.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, wheel: 0, clicked: false };
  const pressed = new Set();

  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; mouse.x = 0; mouse.y = 0; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); mouse.wheel += e.deltaY < 0 ? 1 : -1; }, { passive: false });
  canvas.addEventListener('mousedown', () => { mouse.clicked = true; pressed.add('click'); });

  const held = (...names) => names.some((n) => keys.has(n));

  return {
    snapshot() {
      let bank = (held('arrowright', 'd') ? 1 : 0) - (held('arrowleft', 'a') ? 1 : 0);
      let pitch = (held('arrowup') ? 1 : 0) - (held('arrowdown') ? 1 : 0);
      if (mouse.active && Math.abs(mouse.x) > 0.14) bank += mouse.x * 1.15;
      if (mouse.active && Math.abs(mouse.y) > 0.16) pitch += -mouse.y * 1.05;
      const snap = {
        bank: Math.max(-1, Math.min(1, bank)),
        pitch: Math.max(-1, Math.min(1, pitch)),
        throttleUp: held('w', 'shift'),
        throttleDown: held('s', 'control'),
        brake: held('b'),
        drop: pressed.has(' '),
        wheel: mouse.wheel,
        anyKey: pressed.size > 0,
        start: pressed.has('enter') || pressed.has('click'),
        pause: pressed.has('p') || pressed.has('escape'),
        restart: pressed.has('r'),
        mute: pressed.has('m'),
        camera: pressed.has('c'),
        help: pressed.has('?') || pressed.has('h'),
        calm: pressed.has('1'),
        gusty: pressed.has('2'),
      };
      mouse.wheel = 0;
      pressed.clear();
      return snap;
    },
  };
}
