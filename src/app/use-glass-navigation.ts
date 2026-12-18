import { useRef, type PointerEvent, type MouseEvent } from "react";

type Gesture = {
  id: number;
  horizontal: boolean;
  start: number;
  firstCenter: number;
  step: number;
  buttons: HTMLButtonElement[];
  preview: number;
};

export function useGlassNavigation(onSelect: (index: number) => void) {
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);

  function start(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    suppressClick.current = false;
    const nav = event.currentTarget;
    const buttons = Array.from(nav.querySelectorAll("button"));
    const first = buttons[0].getBoundingClientRect();
    const last = buttons[buttons.length - 1].getBoundingClientRect();
    const horizontal = last.left > first.left + 1;
    const distance = horizontal ? last.left - first.left : last.top - first.top;
    if (!distance) return;

    // Capture on the original button so ordinary taps still produce native clicks.
    const target = event.target instanceof Element ? event.target.closest("button") : null;
    (target ?? nav).setPointerCapture(event.pointerId);
    gesture.current = {
      id: event.pointerId, horizontal, buttons, preview: -1,
      start: horizontal ? event.clientX : event.clientY,
      firstCenter: horizontal ? first.left + first.width / 2 : first.top + first.height / 2,
      step: distance / (buttons.length - 1),
    };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const coordinate = drag.horizontal ? event.clientX : event.clientY;
    if (drag.preview < 0 && Math.abs(coordinate - drag.start) < 6) return;

    // Move only the glass until release. Keep the current page and its inputs mounted.
    const position = Math.max(0, Math.min(drag.buttons.length - 1,
      (coordinate - drag.firstCenter) / drag.step));
    const nav = event.currentTarget;
    nav.dataset.dragging = "";
    nav.style.setProperty("--drag-index", String(position));
    const nearest = Math.round(position);
    if (nearest !== drag.preview) {
      drag.buttons[drag.preview]?.removeAttribute("data-preview");
      drag.buttons[nearest].dataset.preview = "";
      drag.preview = nearest;
    }
  }

  function finish(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    gesture.current = null;
    if (drag.preview < 0) return;
    suppressClick.current = true;
    const nav = event.currentTarget;
    nav.removeAttribute("data-dragging");
    nav.style.removeProperty("--drag-index");
    drag.buttons[drag.preview].removeAttribute("data-preview");
    if (event.type === "pointerup") {
      // Touch browsers can show a keyboard focus ring after a scripted focus.
      if (event.pointerType === "mouse") {
        drag.buttons[drag.preview].focus({ preventScroll: true });
      }
      onSelect(drag.preview);
    }
  }

  return {
    onPointerDown: start,
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onClickCapture(event: MouseEvent<HTMLElement>) {
      // A captured pointer can click the starting button after the drag ends.
      if (suppressClick.current && event.detail > 0) event.stopPropagation();
      suppressClick.current = false;
    },
  };
}
