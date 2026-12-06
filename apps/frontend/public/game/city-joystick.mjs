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
    const distance = Math.hypot(dx, dz);
    const travel = Math.min(1, distance / radius);
    const magnitude = Math.max(0, (travel - DEAD_ZONE) / (1 - DEAD_ZONE));
    const angleX = dx / (distance || 1);
    const angleZ = dz / (distance || 1);

    stick.x = angleX * magnitude;
    stick.z = angleZ * magnitude;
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
    if (base.hasPointerCapture(released)) base.releasePointerCapture(released);
  }

  base.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointerId !== null || !canMove()) return;
    base.setPointerCapture(event.pointerId);
    pointerId = event.pointerId;
    base.classList.add('joystick-active');
    update(event);
  });
  base.addEventListener('pointermove', event => {
    if (event.pointerId !== pointerId) return;
    if (canMove()) update(event);
    else reset();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    base.addEventListener(type, event => {
      if (event.pointerId === pointerId) reset();
    });
  }

  return stick;
}
