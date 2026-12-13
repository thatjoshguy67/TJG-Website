import { useRef, type PointerEvent } from 'react';

type Sample = { y: number; time: number };

export default function SheetHandle({ dismiss }: { dismiss: () => void }) {
  const drag = useRef<{ id: number; origin: number; samples: Sample[] } | null>(null);
  function start(event: PointerEvent<HTMLDivElement>) {
    const dialog = event.currentTarget.closest('dialog');
    if (!dialog || !event.isPrimary || event.button !== 0 || dialog.dataset.closing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // A second touch can interrupt the return spring at any point.
    const transform = getComputedStyle(dialog).transform;
    const offset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
    dialog.setAttribute('data-dragging', '');
    dialog.style.setProperty('--drag', offset + 'px');
    drag.current = { id: event.pointerId, origin: event.clientY - offset,
      samples: [{ y: event.clientY, time: event.timeStamp }] };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || event.pointerId !== gesture.id) return;
    const samples = gesture.samples;
    samples.push({ y: event.clientY, time: event.timeStamp });
    while (samples.length > 1 && event.timeStamp - samples[0].time > 100) samples.shift();
    const offset = Math.max(0, event.clientY - gesture.origin);
    event.currentTarget.closest('dialog')?.style.setProperty('--drag', offset + 'px');
    return offset;
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const dialog = event.currentTarget.closest('dialog');
    const gesture = drag.current;
    if (!dialog || !gesture || event.pointerId !== gesture.id) return;
    const offset = event.type === 'pointerup' ? move(event) : 0;
    const first = gesture.samples[0];
    const speed = (event.clientY - first.y) / Math.max(1, event.timeStamp - first.time);
    drag.current = null;
    dialog.removeAttribute('data-dragging');
    if (offset && (offset > dialog.offsetHeight * .32 || (offset > 12 && speed > .65))) {
      // Retain the drag transform. The exit animation adds only the remaining travel.
      dialog.style.setProperty('--sheet-exit', Math.max(0, innerHeight - dialog.getBoundingClientRect().top) + 'px');
      dismiss();
    } else {
      dialog.style.removeProperty('--drag');
    }
  }

  return <div className="ui-sheet-handle" aria-hidden="true" onPointerDown={start} onPointerMove={move}
    onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} />;
}
