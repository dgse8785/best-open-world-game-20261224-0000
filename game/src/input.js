// Keyboard and mouse state. Movement keys are polled each frame;
// one-shot actions queue up for the main loop to consume.

export const keys = new Set();
export const pressed = new Set();
export const mouse = { x: 0, y: 0, clicked: false, wheel: 0 };

export function initInput(canvas, onAnyKey) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    onAnyKey();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.clicked = true;
    onAnyKey();
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += Math.sign(e.deltaY);
  }, { passive: false });
}

// -1..1 movement vector from WASD / arrows.
export function moveVector() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export const isDown = (...names) => names.some((n) => keys.has(n));
export const wasPressed = (...names) => names.some((n) => pressed.has(n));

export function endFrameInput() {
  pressed.clear();
  mouse.clicked = false;
  mouse.wheel = 0;
}
