const DEAD_ZONE = 0.14;

export function attachJoystick(base, canMove) {
  const thumb = base.querySelector('.joystick-thumb');
  let pointerId = null;
  const stick = { x: 0, z: 0, reset };

  function moveThumb(x, z) {
    thumb.style.setProperty('--joystick-x', `${x}px`);
    thumb.style.setProperty('--joystick-z', `${z}px`);
  }

  function update(event) {
    const rect = base.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dz = event.clientY - (rect.top + rect.height / 2);
    const radius = Math.max(1, (rect.width - thumb.getBoundingClientRect().width) / 2 - 4);
    if (![dx, dz, radius].every(Number.isFinite)) { reset(); return; }
    const distance = Math.hypot(dx, dz);
    const travel = Math.min(1, distance / radius);
    const magnitude = Math.max(0, (travel - DEAD_ZONE) / (1 - DEAD_ZONE));
    const angleX = dx / (distance || 1);
    const angleZ = dz / (distance || 1);

    // Finer corrections at doorways, unchanged full travel.
    const response = magnitude * (0.65 + 0.35 * magnitude);
    stick.x = angleX * response;
    stick.z = angleZ * response;
    moveThumb(angleX * travel * radius, angleZ * travel * radius);
  }

  function reset() {
    if (pointerId === null) return;
    const released = pointerId;
    pointerId = null;
    stick.x = 0;
    stick.z = 0;
    base.classList.remove('joystick-active');
    moveThumb(0, 0);
    // A native capture can disappear between checking and releasing it.
    try { if (base.hasPointerCapture(released)) base.releasePointerCapture(released); } catch {}
  }

  base.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointerId !== null || !canMove()) return;
    // Never start movement if the browser did not accept capture.
    try { base.setPointerCapture(event.pointerId); } catch { return; }
    pointerId = event.pointerId;
    base.classList.add('joystick-active');
    update(event);
  });
  base.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    if (!canMove() || (event.pointerType === 'mouse' && !(event.buttons & 1))) reset();
    else update(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    base.addEventListener(type, event => {
      if (event.pointerId === pointerId) reset();
    });
  }

  return stick;
}
