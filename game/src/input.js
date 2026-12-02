// MOONHARVEST — input. Mouse position in logical coordinates plus a small
// key state. The game loop reads this; it never touches the simulation.

export function createInput(canvas) {
  const input = {
    mouseX: 0,
    mouseY: 0,
    clicked: null,
    keys: {},
    pressed: {},
  };
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys[event.key.toLowerCase()] = true;
    input.pressed[event.key.toLowerCase()] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(event.key.toLowerCase())) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys[event.key.toLowerCase()] = false;
  });
  // Consume the click (one click = one action) and the pressed keys.
  input.takeClick = function takeClick() {
    const c = input.clicked;
    input.clicked = null;
    return c;
  };
  input.takePressed = function takePressed() {
    const p = input.pressed;
    input.pressed = {};
    return p;
  };
  return input;
}
