// Keyboard turns: one keypress is one turn of the roguelike. Arrows and WASD
// move @, Space or . waits, H eats a ration, X throws one to a wolf.
const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** Read one keydown into a turn action, or null when the key is not a turn. */
export function readKeyboardTurn(event) {
  if (event.repeat) return null;
  if (MOVE_KEYS[event.code]) {
    const [dx, dy] = MOVE_KEYS[event.code];
    return { type: 'move', dx, dy };
  }
  if (event.code === 'Space' || event.code === 'Period') return { type: 'wait' };
  if (event.code === 'KeyH' && !event.shiftKey) return { type: 'eat' };
  if (event.code === 'KeyX') return { type: 'throw' };
  return null;
}

export function isConfirmKey(event) {
  return event.code === 'Enter' || event.code === 'Space';
}

export function isRestartKey(event) {
  return event.code === 'KeyR';
}
