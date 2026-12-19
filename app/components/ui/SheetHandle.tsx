import { useEffect, useEffectEvent, useRef } from 'react';

type Sample = { y: number; time: number };

export default function SheetHandle({ dismiss }: { dismiss: () => void }) {
  const handle = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(dismiss);
  useEffect(() => {
    const grip = handle.current!;
    const dialog = grip.closest('dialog')!;
    const body = dialog.querySelector<HTMLElement>('.ui-dialog-body')!;
    let drag: { id: number; x: number; origin: number; samples: Sample[]; active: boolean; scroll: number; panning: boolean } | null = null;
    function activate() {
      if (!drag) return;
      drag.active = true;
      dialog.setPointerCapture(drag.id);
      // Allow a second drag to interrupt the return spring.
      const transform = getComputedStyle(dialog).transform;
      const offset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
      drag.origin -= offset;
      dialog.setAttribute('data-dragging', '');
      dialog.style.setProperty('--drag', offset + 'px');
    }
    function start(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || dialog.dataset.closing || !grip.offsetHeight) return;
      const target = event.target as Element;
      if (target !== grip && (!target.closest('.ui-dialog-body, .ui-dialog-title') ||
        target.closest('input, label, textarea, button, select, a, [contenteditable], [role="slider"], [data-sheet-interactive]'))) return;
      // A mouse drag starting on decorative artwork can otherwise select the
      // controls below it and auto-scroll the body under the pointer.
      if (event.pointerType === 'mouse' && target.closest('[aria-hidden="true"]')) event.preventDefault();
      // On touch, consume the remaining body scroll before translating the sheet.
      // A mouse drag does not normally pan a scroller.
      const scroll = target !== grip ? Math.max(0, body.scrollTop) : 0;
      if (scroll && (event.pointerType !== 'touch' || !body.contains(target))) return;
      drag = { id: event.pointerId, x: event.clientX, origin: event.clientY, active: false, scroll, panning: false,
        samples: [{ y: event.clientY, time: event.timeStamp }] };
      if (target === grip) activate();
    }
    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.active) {
        const dy = event.clientY - drag.origin;
        const dx = Math.abs(event.clientX - drag.x);
        if (Math.max(dx, Math.abs(dy)) < 5) return;
        if (!drag.panning && dy <= dx) { drag = null; return; }
        drag.panning = true;
        if (drag.scroll) {
          body.scrollTop = Math.max(0, drag.scroll - dy);
          if (dy <= drag.scroll) return;
          drag.origin += drag.scroll;
          drag.samples = [{ y: drag.origin, time: event.timeStamp }];
        }
        activate();
      }
      const samples = drag.samples;
      samples.push({ y: event.clientY, time: event.timeStamp });
      while (samples.length > 1 && event.timeStamp - samples[0].time > 100) samples.shift();
      const offset = Math.max(0, event.clientY - drag.origin);
      dialog.style.setProperty('--drag', offset + 'px');
      return offset;
    }
    function pan(event: TouchEvent) {
      if (!drag || event.touches.length !== 1 || !event.cancelable) return;
      const point = event.touches[0];
      if (drag.active || drag.panning || point.clientY - drag.origin > Math.abs(point.clientX - drag.x)) {
        event.preventDefault();
      }
    }
    function end(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      if (event.type === 'lostpointercapture' && event.target !== dialog) return;
      if (!drag.active) { drag = null; return; }
      const offset = event.type === 'pointerup' ? move(event) : 0;
      const first = drag.samples[0];
      const speed = (event.clientY - first.y) / Math.max(1, event.timeStamp - first.time);
      drag = null;
      dialog.removeAttribute('data-dragging');
      if (offset && (offset > dialog.offsetHeight * .32 || (offset > 12 && speed > .65))) {
        dialog.style.setProperty('--sheet-exit', Math.max(0, innerHeight - dialog.getBoundingClientRect().top) + 'px');
        close();
      } else dialog.style.removeProperty('--drag');
    }
    const controller = new AbortController();
    const { signal } = controller;
    dialog.addEventListener('pointerdown', start, { signal });
    dialog.addEventListener('pointermove', move, { signal });
    dialog.addEventListener('touchmove', pan, { signal, passive: false });
    dialog.addEventListener('pointerup', end, { signal });
    dialog.addEventListener('pointercancel', end, { signal });
    dialog.addEventListener('lostpointercapture', end, { signal });
    return () => controller.abort();
  }, []);
  return <div ref={handle} className="ui-sheet-handle" aria-hidden="true" />;
}
