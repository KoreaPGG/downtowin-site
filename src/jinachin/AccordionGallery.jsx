/*! Adapted from React Bits AccordionGallery. Copyright (c) 2026 David Haz.
    License: src/jinachin/REACT-BITS-LICENSE.txt */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./AccordionGallery.css";

export default function AccordionGallery({
  items,
  active,
  onActiveChange,
  onStep,
  onSelect,
  accentColor = "#ffffff",
  overlayColor = "#0b0b0c",
  textColor = "#ffffff",
  height = 460,
  gap = 10,
  radius = 16,
  expandRatio = 0.52,
  duration = 0.6,
  ease = "power3.out",
  parallax = 0.5,
  tilt = 8,
  stagger = 0.06,
  trigger = "hover",
  showLabels = true,
  grayscale = true,
  focusRequest,
  previousPositions,
}) {
  const rootRef = useRef(null);
  const panelRefs = useRef([]);
  const mediaRefs = useRef([]);
  const barRefs = useRef([]);
  const textRefs = useRef([]);
  const timelineRef = useRef(null);
  const firstRunRef = useRef(true);
  const mediaSizeRef = useRef(320);
  const touchPressRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const ignoreHoverUntilRef = useRef(0);
  const [vertical, setVertical] = useState(() => window.matchMedia("(max-width: 520px)").matches);
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const count = items.length;

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 520px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMobile = () => setVertical(mobile.matches);
    const updateMotion = () => setReduced(motion.matches);
    mobile.addEventListener("change", updateMobile);
    motion.addEventListener("change", updateMotion);
    return () => {
      mobile.removeEventListener("change", updateMobile);
      motion.removeEventListener("change", updateMotion);
    };
  }, []);

  const applyLayout = useCallback((animate) => {
    if (!panelRefs.current.length) return;
    const ratio = Math.min(Math.max(expandRatio, 0.2), 0.9);
    const grow = count > 1 ? ratio * (count - 1) / (1 - ratio) : 1;
    timelineRef.current?.kill();
    const dur = animate && !reduced ? duration : 0;
    const timeline = gsap.timeline();

    panelRefs.current.forEach((panel, index) => {
      if (!panel) return;
      const isActive = index === active;
      const rotation = isActive ? 0 : index < active ? tilt : -tilt;
      const shift = Math.max(-1.5, Math.min(1.5, active - index)) * parallax * mediaSizeRef.current * 0.06;
      timeline.to(panel, {
        flexGrow: isActive ? grow : 1,
        ...(vertical ? { rotateX: -rotation } : { rotateY: rotation }),
        "--ag-dim": isActive ? 0 : 0.35,
        duration: dur,
        ease,
      }, 0);
      if (mediaRefs.current[index]) {
        timeline.to(mediaRefs.current[index], {
          xPercent: -50,
          yPercent: -50,
          x: vertical || isActive ? 0 : shift,
          y: vertical && !isActive ? shift : 0,
          "--ag-gray": grayscale && !isActive ? 1 : 0,
          duration: dur,
          ease,
        }, 0);
      }
      if (showLabels && barRefs.current[index] && textRefs.current[index]) {
        timeline.to([barRefs.current[index], textRefs.current[index]], isActive
          ? { opacity: 1, x: 0, duration: dur, ease, stagger: reduced ? 0 : stagger }
          : { opacity: 0, x: -14, duration: dur * 0.6, ease }, 0);
      }
    });
    timelineRef.current = timeline;
  }, [active, count, duration, ease, expandRatio, grayscale, parallax, reduced, showLabels, stagger, tilt, vertical]);

  useLayoutEffect(() => {
    const element = rootRef.current;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const total = vertical ? rect.height : rect.width;
      const usable = Math.max(total - gap * (count - 1), 120);
      mediaSizeRef.current = Math.max(140, usable * Math.min(Math.max(expandRatio, 0.2), 0.9) * 1.22);
      element.style.setProperty("--ag-media-size", `${mediaSizeRef.current}px`);
      applyLayout(!firstRunRef.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [applyLayout, count, expandRatio, gap, vertical]);

  useLayoutEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout, items]);

  useLayoutEffect(() => {
    const previous = previousPositions.current;
    previousPositions.current = new Map();
    if (reduced || !previous.size) return;
    panelRefs.current.forEach((panel, index) => {
      if (!panel) return;
      const old = previous.get(items[index].file);
      const current = panel.getBoundingClientRect();
      const offset = index === 0 ? -30 : 30;
      const x = old ? old.left - current.left : (vertical ? 0 : offset);
      const y = old ? old.top - current.top : (vertical ? offset : 0);
      gsap.fromTo(panel, { x, y, opacity: old ? 1 : 0.4 }, {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 0.6,
        ease: "power3.out",
        overwrite: "auto",
      });
    });
  }, [items, previousPositions, reduced, vertical]);

  useLayoutEffect(() => {
    if (focusRequest.current) {
      focusRequest.current = false;
      panelRefs.current[active]?.focus({ preventScroll: true });
    }
  }, [active, items, focusRequest]);

  useEffect(() => () => {
    timelineRef.current?.kill();
    gsap.killTweensOf(panelRefs.current);
  }, []);

  const finishDrag = (event, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.dragging) return;
    const root = rootRef.current;
    root.classList.remove("is-dragging");
    root.style.removeProperty("translate");
    touchPressRef.current = null;
    suppressClickRef.current = true;
    ignoreHoverUntilRef.current = performance.now() + 500;
    if (!cancelled && Math.abs(drag.distance) >= 40) {
      const count = Math.min(5, Math.max(2, Math.round(Math.abs(drag.distance) / 80)));
      onStep(drag.distance < 0 ? count : -count);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`accordion-gallery${vertical ? " accordion-gallery--vertical" : ""}`}
      style={{
        "--ag-accent": accentColor,
        "--ag-overlay": overlayColor,
        "--ag-text": textColor,
        "--ag-gap": `${gap}px`,
        "--ag-radius": `${radius}px`,
        height: `${height}px`,
      }}
      role="group"
      aria-label="Jinachin 사진 아코디언 갤러리"
      aria-describedby="jinachin-instructions"
      onPointerDownCapture={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClickRef.current = false;
        dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, dragging: false };
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        drag.distance = vertical ? dy : dx;
        const crossDistance = vertical ? dx : dy;
        if (!drag.dragging && Math.abs(crossDistance) > 8 && Math.abs(crossDistance) > Math.abs(drag.distance)) {
          dragRef.current = null;
          return;
        }
        if (!drag.dragging && Math.abs(drag.distance) > 8 && Math.abs(drag.distance) > Math.abs(crossDistance)) {
          drag.dragging = true;
          rootRef.current.setPointerCapture(event.pointerId);
          rootRef.current.classList.add("is-dragging");
        }
        if (drag.dragging) {
          event.preventDefault();
          const offset = Math.max(-80, Math.min(80, drag.distance * 0.4));
          rootRef.current.style.translate = vertical ? `0 ${offset}px` : `${offset}px 0`;
        }
      }}
      onPointerUpCapture={(event) => finishDrag(event)}
      onPointerCancelCapture={(event) => finishDrag(event, true)}
      onClickCapture={(event) => {
        if (suppressClickRef.current && event.detail !== 0) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      {items.map((item, index) => (
        <button
          key={item.file}
          ref={(element) => { panelRefs.current[index] = element; }}
          type="button"
          data-file={item.file}
          className={`ag-panel${index === active ? " ag-panel--active" : ""}`}
          aria-label={`${item.alt}, ${item.position} / ${item.total}`}
          aria-pressed={index === active}
          onPointerEnter={(event) => {
            if (trigger === "hover" && event.pointerType === "mouse"
              && !dragRef.current?.dragging && performance.now() >= ignoreHoverUntilRef.current) onActiveChange(index);
          }}
          onFocus={() => { if (!touchPressRef.current) onActiveChange(index); }}
          onPointerDown={(event) => {
            if (event.pointerType === "touch") touchPressRef.current = { index, wasActive: index === active };
          }}
          onPointerCancel={() => { touchPressRef.current = null; }}
          onClick={(event) => {
            const touchPress = event.detail ? touchPressRef.current : null;
            touchPressRef.current = null;
            if ((touchPress?.index === index && !touchPress.wasActive) || index !== active) onActiveChange(index);
            else onSelect(item.index, event.currentTarget);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowDown") {
              event.preventDefault();
              onStep(1, true);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
              event.preventDefault();
              onStep(-1, true);
            }
          }}
        >
          <span className="ag-panel__frame">
            <span className="ag-panel__media" ref={(element) => { mediaRefs.current[index] = element; }}>
              <img
                src={item.image}
                alt=""
                draggable="false"
                decoding="async"
                onError={(event) => {
                  console.error("Jinachin 썸네일을 불러올 수 없습니다:", item.image);
                  event.currentTarget.hidden = true;
                  event.currentTarget.closest(".ag-panel").classList.add("ag-panel--error");
                }}
              />
            </span>
            <span className="ag-panel__overlay" aria-hidden="true" />
            <span className="ag-panel__error">이미지를 불러올 수 없습니다.</span>
          </span>
          {showLabels && (
            <span className="ag-panel__label" aria-hidden="true">
              <span className="ag-panel__bar" ref={(element) => { barRefs.current[index] = element; }} />
              <span className="ag-panel__text" ref={(element) => { textRefs.current[index] = element; }}>
                {item.label}
              </span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
