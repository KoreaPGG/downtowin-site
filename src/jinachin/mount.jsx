import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import AccordionGallery from "./AccordionGallery";

function JinachinAccordion({ photos, onSelect }) {
  const [start, setStart] = useState(0);
  const [active, setActive] = useState(2);
  const focusRequest = useRef(false);
  const stageRef = useRef(null);
  const previousPositions = useRef(new Map());
  const hovered = useRef(false);
  const pauseUntil = useRef(0);
  const items = useMemo(() => Array.from({ length: 5 }, (_, offset) => {
    const index = (start + offset) % photos.length;
    return {
      ...photos[index],
      image: `assets/jinachin/thumb/${photos[index].file}?v=20261230-2`,
      label: "Jinachin",
      alt: photos[index].label,
      index,
      position: index + 1,
      total: photos.length,
    };
  }), [photos, start]);
  const step = useCallback((amount, focus = false, automatic = false) => {
    focusRequest.current = focus;
    if (!automatic) pauseUntil.current = performance.now() + 5000;
    previousPositions.current = new Map(
      [...stageRef.current.querySelectorAll(".ag-panel")].map((panel) => [panel.dataset.file, panel.getBoundingClientRect()]),
    );
    setStart((current) => ((current + amount) % photos.length + photos.length) % photos.length);
  }, [photos.length]);
  const select = (index) => {
    pauseUntil.current = performance.now() + 5000;
    setActive(index);
  };

  useEffect(() => {
    const stage = stageRef.current;
    let visible = !("IntersectionObserver" in window);
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.1);
      }, { threshold: 0.1 })
      : null;
    observer?.observe(stage);
    const timer = window.setInterval(() => {
      const viewer = document.querySelector(".jinachin-viewer");
      const keyboardFocus = stage.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
      if (visible && !document.hidden && !hovered.current && !keyboardFocus
        && !viewer?.open && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        && performance.now() >= pauseUntil.current) {
        step(1, false, true);
      }
    }, 4000);
    return () => {
      observer?.disconnect();
      window.clearInterval(timer);
    };
  }, [step]);

  return (
    <div
      className="jinachin-accordion-stage"
      ref={stageRef}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") hovered.current = true; }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") hovered.current = false; }}
    >
      <AccordionGallery
        items={items}
        active={active}
        onActiveChange={select}
        onStep={step}
        onSelect={onSelect}
        focusRequest={focusRequest}
        previousPositions={previousPositions}
        expandRatio={0.52}
        trigger="hover"
        overlayColor="#0b0b0c"
        showLabels={false}
      />
    </div>
  );
}

window.mountJinachinAccordion = (element, photos, onSelect) => {
  createRoot(element).render(<JinachinAccordion photos={photos} onSelect={onSelect} />);
};
