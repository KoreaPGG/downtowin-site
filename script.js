const typeSpecimens = document.querySelectorAll(".type-specimen");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const storyViewport = window.matchMedia("(min-height: 600px)");
const wideStoryViewport = window.matchMedia("(min-width: 1440px) and (min-aspect-ratio: 16/9)");
const siteHeader = document.querySelector(".site-header");
const menuToggle = siteHeader?.querySelector(".menu-toggle");
const siteMenu = document.querySelector("#site-menu");
const siteBrand = siteHeader?.querySelector(".site-header-brand");
const mainContent = document.querySelector("main");
const siteFooter = document.querySelector(".site-footer");

if (siteHeader instanceof HTMLElement && siteBrand instanceof HTMLElement) {
  const updateHeaderBrandVisibility = () => {
    const opacity = Math.max(0, Math.min(1, window.scrollY / (window.innerHeight * 0.25)));
    siteHeader.style.setProperty("--header-brand-opacity", String(opacity));
    siteBrand.classList.toggle("is-hero-hidden", opacity === 0);
  };
  window.addEventListener("scroll", updateHeaderBrandVisibility, { passive: true });
  window.addEventListener("resize", updateHeaderBrandVisibility, { passive: true });
  updateHeaderBrandVisibility();
}

if (siteHeader instanceof HTMLElement) {
  const updateHeaderScrollState = () => {
    siteHeader.classList.toggle("is-at-top", window.scrollY <= 0);
  };
  window.addEventListener("scroll", updateHeaderScrollState, { passive: true });
  window.addEventListener("resize", updateHeaderScrollState, { passive: true });
  updateHeaderScrollState();
}

const heroLogoPlus = document.querySelector(".hero-logo-plus");
if (heroLogoPlus instanceof HTMLButtonElement) {
  const openingScreen = document.querySelector(".opening-screen");
  if (openingScreen instanceof HTMLElement && document.documentElement.classList.contains("opening-active")) {
    const positionOpening = () => {
      const bounds = heroLogoPlus.getBoundingClientRect();
      openingScreen.style.setProperty("--opening-x", `${bounds.left + bounds.width / 2}px`);
      openingScreen.style.setProperty("--opening-y", `${bounds.top + bounds.height / 2}px`);
      openingScreen.style.setProperty("--opening-width", `${bounds.width}px`);
      openingScreen.style.setProperty("--opening-height", `${bounds.height}px`);
    };
    const dismissOpening = () => {
      document.documentElement.classList.remove("opening-active");
      window.removeEventListener("resize", positionOpening);
      window.removeEventListener("scroll", dismissOpening);
      document.removeEventListener("focusin", dismissOpening);
      prefersReducedMotion.removeEventListener("change", dismissOpening);
    };
    positionOpening();
    window.addEventListener("resize", positionOpening, { passive: true });
    window.addEventListener("scroll", dismissOpening, { passive: true, once: true });
    document.addEventListener("focusin", dismissOpening, { once: true });
    prefersReducedMotion.addEventListener("change", dismissOpening, { once: true });
    openingScreen.addEventListener("animationend", dismissOpening, { once: true });
    if (window.scrollY !== 0) dismissOpening();
  }
  heroLogoPlus.addEventListener("click", () => {
    if (prefersReducedMotion.matches) return;
    heroLogoPlus.getAnimations().forEach((animation) => animation.cancel());
    heroLogoPlus.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
      { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  });
}

if (siteHeader && menuToggle instanceof HTMLButtonElement && siteMenu instanceof HTMLElement) {
  const menuWheel = siteMenu.querySelector("[data-option-wheel]");
  const menuWheelAnchors = menuWheel instanceof HTMLOListElement
    ? [...menuWheel.querySelectorAll("a[href^='#']")]
    : [];
  const menuWheelRows = menuWheel instanceof HTMLOListElement
    ? [...menuWheel.querySelectorAll(":scope > li")]
    : [];
  const menuWheelConfig = { curve: 1, tilt: 6, blur: 2, fade: 0.25, soundVolume: 0.5 };
  let menuWheelIndex = Math.min(2, menuWheelAnchors.length - 1);
  let wheelAudioContext = null;
  let wheelDelta = 0;
  let pointerStartY = null;
  let activePointerId = null;
  let pointerStartIndex = menuWheelIndex;
  let pointerDragged = false;
  let suppressClickUntil = 0;

  const menuWheelRowHeight = () => {
    const row = menuWheelRows[0];
    const rowHeight = row instanceof HTMLElement
      ? Number.parseFloat(getComputedStyle(row).height)
      : Number.NaN;
    return Number.isFinite(rowHeight) ? rowHeight : 68;
  };

  const playMenuWheelSound = () => {
    if (typeof window.AudioContext !== "function") {
      return;
    }

    wheelAudioContext ??= new window.AudioContext();
    const context = wheelAudioContext;
    const play = () => {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(1150, now);
      oscillator.frequency.exponentialRampToValueAtTime(680, now + 0.05);
      gain.gain.setValueAtTime(0.018 * menuWheelConfig.soundVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.06);
    };

    if (context.state === "suspended") {
      void context.resume().then(play).catch((error) => {
        console.warn("메뉴 휠 효과음을 재생할 수 없습니다.", error);
      });
    } else {
      play();
    }
  };

  const selectMenuWheelItem = (index, { focus = false, playSound = true } = {}) => {
    if (!menuWheelAnchors.length || !(menuWheel instanceof HTMLOListElement)) {
      return;
    }

    const nextIndex = Math.max(0, Math.min(menuWheelAnchors.length - 1, index));
    const changed = nextIndex !== menuWheelIndex;
    menuWheelIndex = nextIndex;
    menuWheel.style.setProperty("--option-wheel-offset", `${-nextIndex * menuWheelRowHeight()}px`);

    menuWheelRows.forEach((row, rowIndex) => {
      const offset = rowIndex - nextIndex;
      const distance = Math.abs(offset);
      row.classList.toggle("is-wheel-active", rowIndex === nextIndex);
      row.style.setProperty("--option-wheel-opacity", String(Math.max(menuWheelConfig.fade, 1 - distance * menuWheelConfig.fade)));
      row.style.setProperty("--option-wheel-blur", `${Math.min(distance * menuWheelConfig.blur, 4)}px`);
      row.style.setProperty("--option-wheel-scale", String(Math.max(0.82, 1 - distance * 0.04)));
      row.style.setProperty("--option-wheel-x", `${-(distance ** 2) * menuWheelConfig.curve * 6}px`);
      row.style.setProperty("--option-wheel-tilt", `${Math.sign(offset) * Math.min(distance * menuWheelConfig.tilt, 18)}deg`);
    });

    if (changed && playSound) {
      playMenuWheelSound();
    }
    if (focus) {
      menuWheelAnchors[nextIndex].focus({ preventScroll: true });
    }
  };

  if (menuWheel instanceof HTMLOListElement && menuWheelAnchors.length) {
    menuWheel.classList.add("is-option-wheel");
    selectMenuWheelItem(menuWheelIndex, { playSound: false });
    window.addEventListener("resize", () => selectMenuWheelItem(menuWheelIndex, { playSound: false }), { passive: true });

    menuWheel.addEventListener("keydown", (event) => {
      let nextIndex = menuWheelIndex;
      if (event.key === "ArrowDown") {
        nextIndex += 1;
      } else if (event.key === "ArrowUp") {
        nextIndex -= 1;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = menuWheelAnchors.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      selectMenuWheelItem(nextIndex, { focus: true });
    });

    menuWheel.addEventListener("focusin", (event) => {
      if (pointerStartY !== null) {
        return;
      }
      const anchor = event.target instanceof Element ? event.target.closest("a[href^='#']") : null;
      const index = menuWheelAnchors.indexOf(anchor);
      if (index >= 0) {
        selectMenuWheelItem(index, { playSound: false });
      }
    });

    menuWheel.addEventListener("wheel", (event) => {
      if (!event.deltaY || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? menuWheelRowHeight() / 3
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? menuWheelRowHeight() * 5 : 1;
      wheelDelta += event.deltaY * multiplier;
      const threshold = menuWheelRowHeight() * 0.45;
      while (Math.abs(wheelDelta) >= threshold) {
        const direction = Math.sign(wheelDelta);
        selectMenuWheelItem(menuWheelIndex + direction);
        wheelDelta -= direction * threshold;
      }
    }, { passive: false });

    menuWheel.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary) {
        return;
      }
      activePointerId = event.pointerId;
      pointerStartY = event.clientY;
      pointerStartIndex = menuWheelIndex;
      pointerDragged = false;
    });

    window.addEventListener("pointermove", (event) => {
      if (pointerStartY === null || activePointerId !== event.pointerId) {
        return;
      }

      const movement = pointerStartY - event.clientY;
      if (Math.abs(movement) > 6) {
        pointerDragged = true;
        menuWheel.classList.add("is-dragging");
      }
      if (!pointerDragged) {
        return;
      }

      event.preventDefault();
      const threshold = menuWheelRowHeight() * 0.42;
      const steps = Math.trunc(movement / threshold);
      selectMenuWheelItem(pointerStartIndex + steps);
    });

    const finishMenuWheelDrag = (event) => {
      if (pointerStartY === null || activePointerId !== event.pointerId) {
        return;
      }
      if (pointerDragged) {
        suppressClickUntil = performance.now() + 400;
      }
      activePointerId = null;
      pointerStartY = null;
      pointerStartIndex = menuWheelIndex;
      pointerDragged = false;
      menuWheel.classList.remove("is-dragging");
    };
    window.addEventListener("pointerup", finishMenuWheelDrag);
    window.addEventListener("pointercancel", finishMenuWheelDrag);

    menuWheel.addEventListener("click", (event) => {
      if (performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        suppressClickUntil = 0;
        return;
      }
      suppressClickUntil = 0;

      const anchor = event.target instanceof Element ? event.target.closest("a[href^='#']") : null;
      const index = menuWheelAnchors.indexOf(anchor);
      if (index >= 0) {
        selectMenuWheelItem(index);
      }
    });
  }

  let menuScrollY = 0;
  const setMenuOpen = (open, restoreFocus = true) => {
    if (open) {
      menuScrollY = window.scrollY;
      document.body.style.setProperty("--menu-scroll-offset", `${-menuScrollY}px`);
    }
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    siteHeader.classList.toggle("is-menu-open", open);
    siteMenu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    if (siteBrand instanceof HTMLElement) {
      siteBrand.inert = open;
    }
    if (mainContent instanceof HTMLElement) {
      mainContent.inert = open;
    }
    if (siteFooter instanceof HTMLElement) {
      siteFooter.inert = open;
    }

    if (open) {
      window.requestAnimationFrame(() => {
        (menuWheelAnchors[menuWheelIndex] ?? siteMenu.querySelector("a[href]"))?.focus({ preventScroll: true });
      });
    } else {
      document.body.style.removeProperty("--menu-scroll-offset");
      window.scrollTo({ top: menuScrollY, behavior: "instant" });
      if (restoreFocus) {
        menuToggle.focus({ preventScroll: true });
      }
    }
  };

  menuToggle.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  siteMenu.addEventListener("click", (event) => {
    if (event.target === siteMenu) {
      setMenuOpen(false);
      return;
    }

    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!(link instanceof HTMLAnchorElement)) {
      return;
    }

    const target = document.querySelector(link.hash);
    if (!(target instanceof HTMLElement)) {
      return;
    }

    event.preventDefault();
    setMenuOpen(false, false);
    window.history.pushState(null, "", link.hash);
    target.scrollIntoView({ behavior: prefersReducedMotion.matches ? "instant" : "smooth", block: "start" });
    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ preventScroll: true });
  });

  document.addEventListener("keydown", (event) => {
    if (menuToggle.getAttribute("aria-expanded") !== "true") {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== "Tab") {
      return;
    }

    const focusable = [menuToggle, ...siteMenu.querySelectorAll('a[href], button:not([disabled])')];
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault();
      focusable.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
      event.preventDefault();
      focusable[0].focus();
    }
  });
}

const projectGallery = document.querySelector(".project-gallery");
if (projectGallery instanceof HTMLElement) {
  const galleryStage = projectGallery.querySelector(".project-gallery-stage");
  const galleryImage = projectGallery.querySelector(".project-gallery-current-image");
  const galleryBackdrop = projectGallery.querySelector(".project-gallery-backdrop");
  const galleryIncomingBackdrop = projectGallery.querySelector(".project-gallery-backdrop-incoming");
  const galleryPreviousCard = projectGallery.querySelector(".project-gallery-card-previous");
  const galleryNextCard = projectGallery.querySelector(".project-gallery-card-next");
  const galleryPreviousImage = galleryPreviousCard?.querySelector("img");
  const galleryNextImage = galleryNextCard?.querySelector("img");
  const galleryCurrentCard = projectGallery.querySelector(".project-gallery-card-current");
  const galleryError = projectGallery.querySelector(".project-gallery-error");
  const galleryStatus = projectGallery.querySelector(".project-gallery-status");
  const changwonImages = [
    ["08.22", "0822", ["image 18.webp", "image 19.webp", "image 23.webp"]],
    ["09.05", "0905", ["뉴 라인업3-1 2.webp"]],
    ["09.13", "0913", ["image 18.webp"]],
    ["09.20", "0920", ["image 18.webp", "image 19.webp", "뉴 라인업3 1.webp", "뉴 라인업3-1 1.webp"]],
    ["10.03", "1003", ["image 18.webp", "image 21.webp", "image 22.webp"]],
    ["11.07", "1107", ["image 18.webp", "image 19.webp", "image 20.webp", "image 21.webp"]],
    ["득점", "득점", ["골.webp", "골-1.webp", "골-2.webp", "골-3.webp"]],
    ["생일", "생일", ["뉴 라인업3.webp", "뉴 라인업3-1.webp"]],
    ["이벤트", "이벤트", ["image 6.webp", "image 7.webp", "image 8.webp", "image 9.webp", "image 10.webp", "image 14.webp", "image 15.webp", "image 16.webp", "image 17.webp"]],
  ].flatMap(([label, folder, files]) => files.map((file, index) => ({
    src: `assets/창원/${folder}/${file}`,
    alt: `창원FC ${label} 이미지 ${index + 1}`,
    label,
  })));
  const gijangImages = [
    ["매치 포스터", [
      "매치포스터 기장토리.png", "매치포스터 김창수.png", "매치포스터 박세웅.png", "매치포스터 박진배.png",
      "매치포스터 어웨이.png", "매치포스터_어웨이.png", "매치포스터_어웨이-1.png", "매치포스터_어웨이-2.png",
      "매치포스터_어웨이-3.png", "매치포스터_어웨이-4.png", "매치포스터_홈.png",
    ]],
    ["라인업", ["starting.png"]],
    ["득점", ["골_강영웅.jpg", "골_공호원.jpg", "골_김경구.png", "골_이주성.png"]],
    ["하프타임", ["하프타임_홈.png"]],
    ["생일", ["생일자_김준수.png", "생일자_윤주훈.png", "생일자_이주성.png"]],
  ].flatMap(([label, files]) => files.map((file, index) => ({
    src: `assets/기장군민/${file.replace(/\.(png|jpg)$/, ".webp")}`,
    alt: `기장군민축구단 ${label} 이미지 ${index + 1}`,
    label,
  })));
  const projectImages = { changwon: changwonImages, gijang: gijangImages };
  let galleryImages = changwonImages;
  let galleryProject = "changwon";
  let galleryIndex = 0;
  let galleryPending = 0;
  let galleryMotion = null;
  let galleryPointer = null;
  let galleryDragged = false;
  let backdropMotion = null;
  const galleryAutoplayInterval = 5000;
  let galleryAutoplayTimer = 0;
  let galleryAutoplayVisible = !("IntersectionObserver" in window);
  let galleryAutoplayHovered = false;
  let galleryAutoplayFocused = false;
  let galleryAutoplaying = false;
  let galleryAutoplayPausedUntil = 0;

  const stopGalleryAutoplay = () => {
    window.clearTimeout(galleryAutoplayTimer);
    galleryAutoplayTimer = 0;
  };

  const scheduleGalleryAutoplay = () => {
    stopGalleryAutoplay();
    if (
      !galleryAutoplayVisible
      || galleryAutoplayHovered
      || galleryAutoplayFocused
      || document.hidden
      || prefersReducedMotion.matches
      || galleryMotion
      || galleryPending !== 0
    ) {
      return;
    }

    const delay = Math.max(galleryAutoplayInterval, galleryAutoplayPausedUntil - performance.now());
    galleryAutoplayTimer = window.setTimeout(() => {
      galleryAutoplayTimer = 0;
      galleryAutoplaying = true;
      moveGallery(1);
      galleryAutoplaying = false;
    }, delay);
  };

  const positionGalleryCard = (offset, scale, drag = 0) => `translate(-50%, -50%) translateX(calc(var(--gallery-step) * ${offset} + ${drag}px)) scale(${scale})`;

  const showGalleryBackdrop = (src, duration) => {
    if (!(galleryBackdrop instanceof HTMLImageElement) || !(galleryIncomingBackdrop instanceof HTMLImageElement)) {
      console.error("프로젝트 이미지 배경을 표시할 수 없습니다.");
      return;
    }

    if (backdropMotion) {
      galleryBackdrop.src = galleryIncomingBackdrop.src;
      backdropMotion.cancel();
    }
    backdropMotion = null;
    galleryIncomingBackdrop.onload = null;
    galleryIncomingBackdrop.onerror = null;
    if (!duration) {
      galleryBackdrop.src = src;
      return;
    }

    let started = false;
    const fadeIn = () => {
      if (started) return;
      started = true;
      backdropMotion = galleryIncomingBackdrop.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration, easing: "ease", fill: "forwards" },
      );
      backdropMotion.onfinish = () => {
        galleryBackdrop.src = src;
        backdropMotion.cancel();
        backdropMotion = null;
      };
    };
    galleryIncomingBackdrop.onload = fadeIn;
    galleryIncomingBackdrop.onerror = () => console.error("프로젝트 이미지 배경을 불러올 수 없습니다:", galleryIncomingBackdrop.src);
    galleryIncomingBackdrop.src = src;
    if (galleryIncomingBackdrop.complete && galleryIncomingBackdrop.naturalWidth) fadeIn();
  };

  const showGalleryImage = (index, direction = 0, drag = 0, updateBackdrop = true) => {
    if (
      !(galleryImage instanceof HTMLImageElement)
      || !(galleryBackdrop instanceof HTMLImageElement)
      || !(galleryStage instanceof HTMLElement)
      || !(galleryCurrentCard instanceof HTMLElement)
      || !(galleryPreviousCard instanceof HTMLButtonElement)
      || !(galleryNextCard instanceof HTMLButtonElement)
      || !(galleryPreviousImage instanceof HTMLImageElement)
      || !(galleryNextImage instanceof HTMLImageElement)
      || !(galleryError instanceof HTMLElement)
      || !(galleryStatus instanceof HTMLElement)
    ) {
      console.error("프로젝트 이미지 슬라이드를 표시할 수 없습니다.");
      return;
    }

    galleryIndex = index;
    const image = galleryImages[galleryIndex];
    galleryImage.hidden = false;
    galleryError.hidden = true;
    galleryImage.alt = image.alt;
    galleryImage.src = image.src;
    const duration = direction && !prefersReducedMotion.matches ? 460 : 0;
    if (updateBackdrop) showGalleryBackdrop(image.src, duration);
    galleryPreviousImage.src = galleryImages[(galleryIndex - 1 + galleryImages.length) % galleryImages.length].src;
    galleryNextImage.src = galleryImages[(galleryIndex + 1) % galleryImages.length].src;
    galleryStatus.textContent = `${image.label} · ${galleryIndex + 1} / ${galleryImages.length}`;
    if (duration) {
      const options = { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
      const animateCard = (card, from, to, startOpacity, endOpacity) => card.animate(
        [{ transform: positionGalleryCard(from, from === 0 ? 1 : 0.8, drag), opacity: startOpacity },
          { transform: positionGalleryCard(to, to === 0 ? 1 : 0.8), opacity: endOpacity }],
        options,
      );
      animateCard(galleryPreviousCard, -1 + direction, -1, direction > 0 ? 1 : 0, 0.6);
      animateCard(galleryNextCard, 1 + direction, 1, direction < 0 ? 1 : 0, 0.6);
      galleryMotion = animateCard(galleryCurrentCard, direction, 0, 0.6, 1);
      galleryMotion.onfinish = () => {
        galleryMotion = null;
        advanceGallery();
      };
    }
  };

  const advanceGallery = () => {
    while (!galleryMotion && galleryPending !== 0) {
      const direction = Math.sign(galleryPending);
      galleryPending -= direction;
      showGalleryImage((galleryIndex + direction + galleryImages.length) % galleryImages.length, direction);
    }
    if (!galleryMotion && galleryPending === 0) {
      scheduleGalleryAutoplay();
    }
  };

  const coastGallery = (direction, drag, count, step, preloads) => {
    if (!(galleryStage instanceof HTMLElement)) {
      console.error("프로젝트 이미지 슬라이드를 표시할 수 없습니다.");
      return;
    }
    const start = Math.min(1, Math.abs(drag) / step);
    const duration = 350 + count * 160;
    const options = { duration, easing: "cubic-bezier(0.16, 0.6, 0.22, 1)", fill: "both" };
    const layer = document.createElement("div");
    layer.className = "project-gallery-coast";
    layer.setAttribute("aria-hidden", "true");

    for (let order = -1; order <= count + 1; order += 1) {
      const index = (galleryIndex + direction * order + galleryImages.length) % galleryImages.length;
      const card = document.createElement("div");
      const img = preloads.get(index) || document.createElement("img");
      card.className = "project-gallery-card";
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      img.onerror = () => console.error("프로젝트 이미지를 불러올 수 없습니다:", img.src);
      if (!preloads.has(index)) img.src = galleryImages[index].src;
      card.append(img);
      layer.append(card);

      const stops = [start, count, order - 1.4, order - 1, order, order + 1, order + 1.4]
        .filter((progress) => progress >= start && progress <= count)
        .sort((a, b) => a - b)
        .filter((progress, i, values) => i === 0 || progress !== values[i - 1]);
      const frames = stops.map((progress) => {
        const distance = Math.abs(order - progress);
        const initial = progress === start && Math.abs(order) <= 1;
        const scale = initial ? (order === 0 ? 1 : 0.8) : 1 - 0.2 * Math.min(distance, 1);
        const opacity = initial ? (order === 0 ? 1 : 0.6)
          : distance <= 1 ? 1 - 0.4 * distance : Math.max(0, 0.6 * (1.4 - distance) / 0.4);
        return {
          offset: (progress - start) / (count - start),
          transform: positionGalleryCard(direction * (order - progress), scale),
          opacity,
          zIndex: initial ? (order === 0 ? 2 : 1) : (distance < 0.5 ? 2 : 1),
        };
      });
      card.animate(frames, options);
    }

    galleryStage.append(layer);
    galleryStage.classList.add("is-coasting");
    const target = (galleryIndex + direction * count + galleryImages.length) % galleryImages.length;
    showGalleryBackdrop(galleryImages[target].src, duration);
    galleryMotion = layer.animate([{ opacity: 1 }, { opacity: 1 }], options);
    galleryMotion.onfinish = () => {
      galleryMotion = null;
      layer.remove();
      galleryStage.classList.remove("is-coasting");
      showGalleryImage(target, 0, 0, false);
      advanceGallery();
    };
  };

  const moveGallery = (direction, drag = 0, count = 1, step = 0, preloads = new Map()) => {
    if (!galleryAutoplaying) {
      galleryAutoplayPausedUntil = performance.now() + galleryAutoplayInterval;
    }
    if (galleryPointer?.dragging && galleryStage instanceof HTMLElement) {
      if (galleryStage.hasPointerCapture(galleryPointer.id)) {
        galleryStage.releasePointerCapture(galleryPointer.id);
      }
      resetGalleryDrag(galleryPointer.drag, false);
      galleryPointer = null;
    }
    if (drag && !galleryMotion && galleryPending === 0) {
      if (count > 1 && step > 0 && !prefersReducedMotion.matches) {
        coastGallery(direction, drag, count, step, preloads);
        return;
      }
      galleryPending = direction * (count - 1);
      showGalleryImage((galleryIndex + direction + galleryImages.length) % galleryImages.length, direction, drag);
      if (!galleryMotion) advanceGallery();
      return;
    }
    galleryPending += direction;
    advanceGallery();
  };

  const resetGalleryDrag = (drag, animate) => {
    if (!(galleryStage instanceof HTMLElement)) return;
    galleryStage.style.removeProperty("--gallery-drag");
    galleryStage.classList.remove("is-dragging");
    if (!drag || !animate || prefersReducedMotion.matches) return;

    const options = { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
    for (const [card, offset, scale] of [
      [galleryPreviousCard, -1, 0.8],
      [galleryCurrentCard, 0, 1],
      [galleryNextCard, 1, 0.8],
    ]) {
      if (!(card instanceof HTMLElement)) continue;
      const animation = card.animate(
        [{ transform: positionGalleryCard(offset, scale, drag) }, { transform: positionGalleryCard(offset, scale) }],
        options,
      );
      if (card === galleryCurrentCard) {
        galleryMotion = animation;
        animation.onfinish = () => {
          galleryMotion = null;
          advanceGallery();
        };
      }
    }
  };

  galleryPreviousCard?.addEventListener("click", () => moveGallery(-1));
  galleryNextCard?.addEventListener("click", () => moveGallery(1));
  galleryStage?.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || galleryMotion || !(galleryCurrentCard instanceof HTMLElement)
      || !(galleryNextCard instanceof HTMLElement) || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    galleryDragged = false;
    const currentBounds = galleryCurrentCard.getBoundingClientRect();
    const nextBounds = galleryNextCard.getBoundingClientRect();
    const step = nextBounds.left + nextBounds.width / 2 - currentBounds.left - currentBounds.width / 2;
    galleryPointer = {
      id: event.pointerId, x: event.clientX, y: event.clientY, drag: 0, dragging: false, step,
      samples: [{ x: event.clientX, time: event.timeStamp }], preloads: new Map(),
    };
  });
  const recordGalleryPointer = (event) => {
    galleryPointer.samples.push({ x: event.clientX, time: event.timeStamp });
    galleryPointer.samples = galleryPointer.samples.filter((sample) => event.timeStamp - sample.time <= 120);
  };
  galleryStage?.addEventListener("pointermove", (event) => {
    if (!galleryPointer || event.pointerId !== galleryPointer.id || !(galleryStage instanceof HTMLElement)) return;
    const dx = event.clientX - galleryPointer.x;
    const dy = event.clientY - galleryPointer.y;
    if (!galleryPointer.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        galleryPointer = null;
        return;
      }
      galleryPointer.dragging = true;
      galleryDragged = true;
      galleryStage.setPointerCapture(event.pointerId);
      galleryStage.classList.add("is-dragging");
    }
    recordGalleryPointer(event);
    galleryPointer.drag = Math.max(-galleryPointer.step, Math.min(galleryPointer.step, dx));
    galleryStage.style.setProperty("--gallery-drag", `${galleryPointer.drag}px`);
    if (Math.abs(dx) >= 30) {
      const direction = dx < 0 ? 1 : -1;
      for (let order = 2; order <= 5; order += 1) {
        const index = (galleryIndex + direction * order + galleryImages.length) % galleryImages.length;
        if (galleryPointer.preloads.has(index)) continue;
        const img = new Image();
        img.decoding = "async";
        img.onerror = () => console.error("프로젝트 이미지를 불러올 수 없습니다:", img.src);
        img.src = galleryImages[index].src;
        galleryPointer.preloads.set(index, img);
      }
    }
  });
  galleryStage?.addEventListener("click", (event) => {
    if (galleryDragged && event.detail !== 0) {
      event.preventDefault();
      event.stopPropagation();
      galleryDragged = false;
    }
  }, true);
  window.addEventListener("pointerup", (event) => {
    if (!galleryPointer || event.pointerId !== galleryPointer.id) {
      return;
    }
    recordGalleryPointer(event);
    const { drag, dragging, samples, step, preloads } = galleryPointer;
    galleryPointer = null;
    if (dragging && Math.abs(drag) >= 50) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const elapsed = last.time - first.time;
      const velocity = elapsed > 0 ? (last.x - first.x) / elapsed : 0;
      const count = velocity * drag > 0 ? 1 + Math.min(3, Math.floor(Math.abs(velocity) / 0.65)) : 1;
      resetGalleryDrag(drag, false);
      moveGallery(drag < 0 ? 1 : -1, drag, count, step, preloads);
    } else if (dragging) {
      resetGalleryDrag(drag, true);
    }
  });
  window.addEventListener("pointercancel", (event) => {
    if (galleryPointer?.id === event.pointerId) {
      resetGalleryDrag(galleryPointer.drag, galleryPointer.dragging);
      galleryPointer = null;
    }
  });
  galleryImage?.addEventListener("error", () => {
    if (galleryImage instanceof HTMLImageElement && galleryError instanceof HTMLElement) {
      console.error("프로젝트 이미지를 불러올 수 없습니다:", galleryImage.src);
      galleryImage.hidden = true;
      galleryError.hidden = false;
    }
  });

  projectGallery.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      moveGallery(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  galleryStage?.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") {
      galleryAutoplayHovered = true;
      stopGalleryAutoplay();
    }
  });
  galleryStage?.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") {
      galleryAutoplayHovered = false;
      scheduleGalleryAutoplay();
    }
  });
  projectGallery.addEventListener("focusin", () => {
    const activeElement = document.activeElement;
    galleryAutoplayFocused = activeElement instanceof HTMLElement
      && activeElement.matches(":focus-visible");
    if (galleryAutoplayFocused) {
      stopGalleryAutoplay();
    }
  });
  projectGallery.addEventListener("focusout", () => {
    const activeElement = document.activeElement;
    galleryAutoplayFocused = projectGallery.contains(activeElement)
      && activeElement instanceof HTMLElement
      && activeElement.matches(":focus-visible");
    if (!galleryAutoplayFocused) {
      scheduleGalleryAutoplay();
    }
  });
  document.addEventListener("visibilitychange", scheduleGalleryAutoplay);
  prefersReducedMotion.addEventListener("change", scheduleGalleryAutoplay);
  if ("IntersectionObserver" in window) {
    const galleryVisibilityObserver = new IntersectionObserver((entries) => {
      galleryAutoplayVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.1);
      scheduleGalleryAutoplay();
    }, { threshold: 0.1 });
    galleryVisibilityObserver.observe(projectGallery);
  }
  projectGallery.addEventListener("projectchange", (event) => {
    const project = event.detail;
    if (!Object.hasOwn(projectImages, project) || project === galleryProject) return;
    if (galleryStage instanceof HTMLElement) {
      if (galleryPointer && galleryStage.hasPointerCapture(galleryPointer.id)) {
        galleryStage.releasePointerCapture(galleryPointer.id);
      }
      galleryStage.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      galleryStage.querySelector(".project-gallery-coast")?.remove();
      galleryStage.classList.remove("is-coasting", "is-dragging");
      galleryStage.style.removeProperty("--gallery-drag");
    }
    galleryPointer = null;
    galleryDragged = false;
    galleryMotion = null;
    galleryPending = 0;
    galleryProject = project;
    galleryImages = projectImages[project];
    const projectName = project === "gijang" ? "기장군민축구단" : "창원FC";
    projectGallery.setAttribute("aria-label", `${projectName} 이미지 슬라이드. 좌우로 밀거나 양옆 이미지를 선택해 이동할 수 있습니다.`);
    showGalleryImage(0);
    galleryAutoplayPausedUntil = performance.now() + galleryAutoplayInterval;
    scheduleGalleryAutoplay();
  });
  showGalleryImage(0);
  scheduleGalleryAutoplay();
}


const jinachinAccordion = document.querySelector(".jinachin-accordion");
const jinachinViewer = document.querySelector(".jinachin-viewer");
if (jinachinAccordion instanceof HTMLElement && jinachinViewer instanceof HTMLDialogElement) {
  const viewerFrame = jinachinViewer.querySelector(".jinachin-viewer-image");
  const viewerImage = jinachinViewer.querySelector(".jinachin-viewer-image img");
  const viewerError = jinachinViewer.querySelector(".jinachin-error");
  const viewerStatus = jinachinViewer.querySelector(".jinachin-status");
  const closeButton = jinachinViewer.querySelector(".jinachin-close");
  const loadError = jinachinAccordion.querySelector(".jinachin-load-error");
  if (viewerFrame instanceof HTMLElement && viewerImage instanceof HTMLImageElement && viewerError instanceof HTMLElement
    && viewerStatus instanceof HTMLElement && closeButton instanceof HTMLButtonElement
    && loadError instanceof HTMLElement) {
    const groups = [
      { prefix: "gijang", count: 30, label: "스포츠 기장" },
      { prefix: "changwon", count: 23, label: "스포츠 창원" },
      { prefix: "fashion", count: 11, label: "패션" },
    ];
    const photos = Array.from({ length: Math.max(...groups.map((group) => group.count)) }, (_, index) =>
      groups.filter((group) => index < group.count).map((group) => ({
        file: `${group.prefix}-${String(index + 1).padStart(2, "0")}.webp`,
        label: `Jinachin ${group.label} 사진 ${index + 1}`,
      })),
    ).flat();
    let activeIndex = 0;
    let opener = null;
    const showPhoto = (index) => {
      activeIndex = (index + photos.length) % photos.length;
      const photo = photos[activeIndex];
      viewerImage.hidden = true;
      viewerError.hidden = true;
      viewerImage.alt = photo.label;
      viewerStatus.textContent = `${activeIndex + 1} / ${photos.length}`;
      viewerImage.src = `assets/jinachin/full/${photo.file}`;
    };
    viewerImage.addEventListener("load", () => { viewerImage.hidden = false; });
    viewerImage.addEventListener("error", () => {
      console.error("Jinachin 사진을 불러올 수 없습니다:", viewerImage.src);
      viewerImage.hidden = true;
      viewerError.hidden = false;
    });
    closeButton.addEventListener("click", () => jinachinViewer.close());
    let viewerPress = null;
    viewerFrame.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      viewerPress = { id: event.pointerId, x: event.clientX, y: event.clientY };
      viewerFrame.setPointerCapture(event.pointerId);
    });
    viewerFrame.addEventListener("pointerup", (event) => {
      if (!viewerPress || viewerPress.id !== event.pointerId) return;
      const dx = event.clientX - viewerPress.x;
      const dy = event.clientY - viewerPress.y;
      viewerPress = null;
      if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) {
        showPhoto(activeIndex + (dx < 0 ? 1 : -1));
      }
    });
    viewerFrame.addEventListener("pointercancel", () => { viewerPress = null; });
    jinachinViewer.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        jinachinViewer.close();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        showPhoto(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
      }
    });
    jinachinViewer.addEventListener("close", () => {
      document.documentElement.classList.remove("jinachin-viewer-open");
      opener?.focus({ preventScroll: true });
    });
    if (typeof window.mountJinachinAccordion === "function") {
      window.mountJinachinAccordion(jinachinAccordion, photos, (index, button) => {
        opener = button;
        showPhoto(index);
        jinachinViewer.showModal();
        document.documentElement.classList.add("jinachin-viewer-open");
        closeButton.focus({ preventScroll: true });
      });
    } else {
      console.error("Jinachin 아코디언 갤러리를 불러올 수 없습니다.");
      loadError.hidden = false;
    }
  }
}

const dasiProject = document.querySelector(".project-dasi");
const dasiRing = dasiProject?.querySelector(".project-dasi-ring");
const dasiRingControl = dasiRing?.querySelector(".project-dasi-ring-control");
const dasiWheel = dasiRing?.querySelector(".project-dasi-wheel");
const dasiLogoLink = dasiRing?.querySelector(".project-dasi-logo-link");
const dasiLinks = dasiProject?.querySelector(".project-dasi-links");
const dasiSlides = dasiProject?.querySelector(".project-dasi-slides");
const dasiSlideImages = dasiSlides?.querySelectorAll(".project-dasi-slide");
const dasiSlideStatus = dasiSlides?.querySelector(".project-dasi-slide-status");
const dasiSlideError = dasiSlides?.querySelector(".project-dasi-slide-error");
if (dasiProject instanceof HTMLElement && dasiRing instanceof HTMLElement
  && dasiRingControl instanceof HTMLButtonElement && dasiWheel instanceof HTMLElement
  && dasiLogoLink instanceof HTMLButtonElement && dasiLinks instanceof HTMLElement
  && dasiSlides instanceof HTMLElement
  && dasiSlideImages?.length === 2 && dasiSlideStatus instanceof HTMLElement
  && dasiSlideError instanceof HTMLElement) {
  const images = [
    ["dasi-02.webp", "로고타입"],
    ["dasi-03.webp", "컬러 시스템"],
    ["dasi-symbol.webp", "심볼"],
    ["dasi-message.webp", "브랜드 메시지"],
    ["dasi-mobile.webp", "모바일 로고"],
    ["dasi-identity.webp", "로고와 심볼"],
    ["dasi-image-008.webp", "브랜드 이미지"],
  ];
  let angle = 0;
  let pointer = null;
  let sequence = 0;
  let sequenceActive = false;
  let slideTimer = null;
  let fadeTimer = null;
  let idleMotion = null;
  let launchMotion = null;
  let suppressClick = false;

  const stopRotation = () => {
    const transform = getComputedStyle(dasiWheel).transform;
    if (transform !== "none") {
      const matrix = new DOMMatrixReadOnly(transform);
      angle = Math.atan2(matrix.b, matrix.a);
    }
    dasiWheel.getAnimations().forEach((animation) => animation.cancel());
    idleMotion = null;
    dasiWheel.style.animation = "none";
    dasiWheel.style.transform = `rotate(${angle}rad)`;
  };
  const startRotation = () => {
    if (idleMotion) idleMotion.cancel();
    dasiWheel.style.transform = `rotate(${angle}rad)`;
    if (prefersReducedMotion.matches) return;
    idleMotion = dasiWheel.animate(
      [{ transform: `rotate(${angle}rad)` }, { transform: `rotate(${angle + 2 * Math.PI}rad)` }],
      { duration: 24000, iterations: Infinity },
    );
  };
  const positionLinks = () => {
    const projectBounds = dasiProject.getBoundingClientRect();
    const logoBounds = dasiLogoLink.getBoundingClientRect();
    const menuBounds = dasiLinks.getBoundingClientRect();
    const padding = 8;
    const left = logoBounds.left + logoBounds.width / 2 - projectBounds.left - menuBounds.width / 2;
    const above = logoBounds.top - projectBounds.top - menuBounds.height - padding;
    const top = above >= padding ? above : logoBounds.bottom - projectBounds.top + padding;
    dasiLinks.style.left = `${Math.max(padding, Math.min(left, projectBounds.width - menuBounds.width - padding))}px`;
    dasiLinks.style.top = `${Math.max(padding, Math.min(top, projectBounds.height - menuBounds.height - padding))}px`;
  };
  const setLinksOpen = (open, restoreFocus = false) => {
    dasiLinks.hidden = !open;
    dasiLogoLink.setAttribute("aria-expanded", String(open));
    if (open) {
      positionLinks();
      dasiLinks.querySelector("a")?.focus({ preventScroll: true });
    } else if (restoreFocus && !dasiProject.hidden) {
      dasiLogoLink.focus({ preventScroll: true });
    }
  };
  const stopSlides = (restoreFocus = false, fade = true) => {
    sequence += 1;
    sequenceActive = false;
    clearTimeout(slideTimer);
    clearTimeout(fadeTimer);
    if (launchMotion) launchMotion.cancel();
    launchMotion = null;
    dasiSlides.classList.remove("is-visible");
    const hide = () => {
      dasiSlides.hidden = true;
      dasiSlideError.hidden = true;
      dasiSlideImages.forEach((image) => {
        image.classList.remove("is-visible");
        image.alt = "";
      });
      dasiRingControl.disabled = false;
      dasiLogoLink.disabled = false;
      if (restoreFocus && !dasiProject.hidden) dasiRingControl.focus();
    };
    if (fade && !prefersReducedMotion.matches && !dasiSlides.hidden) {
      slideTimer = setTimeout(hide, 900);
    } else {
      hide();
    }
  };
  const showSlide = (index, currentSequence, focusSlides, delay = 0) => {
    if (currentSequence !== sequence || dasiProject.hidden) return;
    if (index >= images.length) {
      stopSlides(dasiSlides.contains(document.activeElement));
      return;
    }
    const [file, label] = images[index];
    const image = new Image();
    const started = performance.now();
    image.onload = () => {
      if (currentSequence !== sequence || dasiProject.hidden) return;
      slideTimer = setTimeout(() => {
        if (currentSequence !== sequence || dasiProject.hidden) return;
        const slide = dasiSlideImages[index % 2];
        const previous = dasiSlideImages[(index + 1) % 2];
        slide.src = image.src;
        slide.alt = `dasi, ${label}`;
        previous.alt = "";
        dasiSlideStatus.textContent = `${label} · ${index + 1} / ${images.length}`;
        slide.style.zIndex = "2";
        previous.style.zIndex = "1";
        if (index === 0) {
          slide.classList.add("is-visible");
          previous.classList.remove("is-visible");
          dasiSlides.hidden = false;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (currentSequence !== sequence) return;
            dasiSlides.classList.add("is-visible");
            if (focusSlides) dasiSlides.focus({ preventScroll: true });
          }));
        } else {
          requestAnimationFrame(() => {
            if (currentSequence !== sequence) return;
            slide.classList.add("is-visible");
            fadeTimer = setTimeout(() => previous.classList.remove("is-visible"), 900);
          });
        }
        slideTimer = setTimeout(() => showSlide(index + 1, currentSequence, false), 4800);
      }, Math.max(0, delay - (performance.now() - started)));
    };
    image.onerror = () => {
      if (currentSequence !== sequence) return;
      console.error("dasi, 프로젝트 이미지를 불러올 수 없습니다:", image.src);
      dasiSlideStatus.textContent = "이미지를 불러올 수 없습니다.";
      dasiSlideError.hidden = false;
      dasiSlides.hidden = false;
      dasiSlides.classList.add("is-visible");
      if (focusSlides) {
        requestAnimationFrame(() => {
          if (currentSequence === sequence) dasiSlides.focus({ preventScroll: true });
        });
      }
    };
    image.src = `assets/dasi,/${file}`;
  };
  const startSlides = (focusSlides = false, direction = 1) => {
    if (sequenceActive || dasiProject.hidden) return;
    clearTimeout(slideTimer);
    sequenceActive = true;
    setLinksOpen(false);
    dasiRingControl.disabled = true;
    dasiLogoLink.disabled = true;
    const duration = prefersReducedMotion.matches ? 0 : 1650;
    if (duration) {
      stopRotation();
      const target = angle + direction * 6 * Math.PI;
      idleMotion = dasiWheel.animate(
        [{ transform: `rotate(${angle}rad)` }, { transform: `rotate(${target}rad)` }],
        { duration, easing: "linear", fill: "forwards" },
      );
      idleMotion.onfinish = () => {
        angle = target;
        dasiWheel.style.transform = `rotate(${angle}rad)`;
        idleMotion.cancel();
        idleMotion = null;
        startRotation();
      };
      launchMotion = dasiRing.animate(
        [
          { transform: "translate(-50%, -50%) scale(1)", opacity: 1, offset: 0 },
          { transform: "translate(-50%, -50%) scale(1)", opacity: 1, offset: 0.68, easing: "cubic-bezier(0.55, 0, 0.9, 0.5)" },
          { transform: "translate(-50%, -50%) scale(5)", opacity: 0, offset: 1 },
        ],
        { duration, fill: "forwards" },
      );
    } else {
      startRotation();
    }
    showSlide(0, ++sequence, focusSlides, Math.max(0, duration - 300));
  };
  const pointerAngle = (event) => {
    const bounds = dasiRing.getBoundingClientRect();
    return Math.atan2(event.clientY - bounds.top - bounds.height / 2, event.clientX - bounds.left - bounds.width / 2);
  };
  const recordPointer = (time) => {
    pointer.samples.push({ angle: pointer.total, time });
    pointer.samples = pointer.samples.filter((sample) => time - sample.time <= 140);
  };
  dasiRing.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    stopRotation();
    suppressClick = false;
    pointer = {
      id: event.pointerId, target, x: event.clientX, y: event.clientY,
      lastAngle: pointerAngle(event), total: 0, moved: false,
      samples: [{ angle: 0, time: event.timeStamp }],
    };
    target.setPointerCapture(event.pointerId);
  });
  dasiRing.addEventListener("pointermove", (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const currentAngle = pointerAngle(event);
    const difference = currentAngle - pointer.lastAngle;
    const delta = Math.atan2(Math.sin(difference), Math.cos(difference));
    pointer.lastAngle = currentAngle;
    pointer.total += delta;
    pointer.moved ||= Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= 8;
    angle += delta;
    dasiWheel.style.transform = `rotate(${angle}rad)`;
    recordPointer(event.timeStamp);
  });
  const finishPointer = (event, cancelled) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    recordPointer(event.timeStamp);
    const first = pointer.samples[0];
    const last = pointer.samples[pointer.samples.length - 1];
    const elapsed = last.time - first.time;
    const velocity = elapsed > 0 ? (last.angle - first.angle) / elapsed : 0;
    const fast = !cancelled && Math.abs(pointer.total) >= 0.35 && Math.abs(velocity) >= 0.004;
    suppressClick = pointer.moved || cancelled;
    pointer = null;
    if (fast) {
      startSlides(false, Math.sign(velocity));
    } else {
      startRotation();
    }
  };
  dasiRing.addEventListener("pointerup", (event) => finishPointer(event, false));
  dasiRing.addEventListener("pointercancel", (event) => finishPointer(event, true));
  dasiRingControl.addEventListener("click", (event) => {
    if (event.detail === 0) startSlides(true);
  });
  dasiLogoLink.addEventListener("click", (event) => {
    if (event.detail !== 0 && suppressClick) {
      suppressClick = false;
      return;
    }
    if (dasiLinks.hidden) {
      stopRotation();
      setLinksOpen(true);
    } else {
      setLinksOpen(false, true);
      startRotation();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!dasiLinks.hidden && event.target instanceof Node
      && !dasiLinks.contains(event.target) && !dasiLogoLink.contains(event.target)) {
      setLinksOpen(false);
      if (!pointer) startRotation();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dasiLinks.hidden) {
      event.preventDefault();
      setLinksOpen(false, true);
      startRotation();
    }
  });
  window.addEventListener("resize", () => {
    if (!dasiLinks.hidden) positionLinks();
  });
  dasiSlides.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      stopSlides(true);
    }
  });
  dasiProject.closest(".project-dialog")?.addEventListener("projectselectionchange", () => {
    if (dasiProject.hidden) {
      if (pointer && pointer.target.hasPointerCapture(pointer.id)) pointer.target.releasePointerCapture(pointer.id);
      pointer = null;
      setLinksOpen(false);
      stopSlides(false, false);
      stopRotation();
    } else if (sequenceActive) {
      stopSlides(dasiSlides.contains(document.activeElement));
    } else if (!pointer) {
      setLinksOpen(false);
      startRotation();
    }
  });
  prefersReducedMotion.addEventListener("change", () => {
    stopRotation();
    if (prefersReducedMotion.matches && launchMotion) {
      launchMotion.cancel();
      launchMotion = null;
    }
    if (!pointer && dasiLinks.hidden && !dasiProject.hidden) startRotation();
  });
}

document.querySelectorAll(".project-dialog").forEach((projectSection) => {
  const projectSelector = projectSection?.querySelector(".project-selector");
  const projectLensSurface = projectSelector?.querySelector(".project-selector-lens-surface");
  const sectionGallery = projectSection?.querySelector(".project-gallery");
  const projectDasi = projectSection?.querySelector(".project-dasi");
  const projectOvle = projectSection?.querySelector(".project-ovle");
  const ovleVideo = projectOvle?.querySelector("iframe");
  const projectPlaceholder = projectSection?.querySelector(".project-placeholder");
  const projectPlaceholderTitle = projectPlaceholder?.querySelector(".project-placeholder-title");
  if (projectSection instanceof HTMLElement && projectSelector instanceof HTMLElement
    && projectPlaceholder instanceof HTMLElement
    && projectPlaceholderTitle instanceof HTMLElement && projectLensSurface instanceof HTMLElement) {
    const projectButtons = [...projectSelector.querySelectorAll("button[data-project]")];
    const updateOvleVideo = () => {
      if (!(projectOvle instanceof HTMLElement) || !(ovleVideo instanceof HTMLIFrameElement)) return;
      const bounds = projectSection.getBoundingClientRect();
      const visible = !projectOvle.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight;
      if (visible && !ovleVideo.hasAttribute("src")) {
        const src = ovleVideo.dataset.src;
        if (!src) {
          console.error("Ovle 영상 주소를 찾을 수 없습니다.");
          return;
        }
        ovleVideo.src = src;
      } else if (!visible && ovleVideo.hasAttribute("src")) {
        ovleVideo.removeAttribute("src");
      }
    };
    window.addEventListener("scroll", updateOvleVideo, { passive: true });
    window.addEventListener("resize", updateOvleVideo, { passive: true });
    let lensMotion = null;
    let pressedPointer = null;
    const resetLensPress = (event) => {
      if (event.pointerId !== pressedPointer) return;
      pressedPointer = null;
      projectSelector.classList.remove("is-pressing");
      const selectedIndex = projectButtons.findIndex((button) => button.getAttribute("aria-pressed") === "true");
      projectSelector.style.setProperty("--active-project", String(selectedIndex));
    };
    window.addEventListener("pointerup", resetLensPress);
    window.addEventListener("pointercancel", resetLensPress);
    projectButtons.forEach((button, index) => {
      button.addEventListener("pointerdown", (event) => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        pressedPointer = event.pointerId;
        if (lensMotion) lensMotion.cancel();
        projectSelector.style.setProperty("--active-project", String(index));
        projectSelector.classList.add("is-pressing");
      });
      button.addEventListener("click", () => {
        const hasGallery = button.dataset.project === "changwon" || button.dataset.project === "gijang";
        const hasDasi = button.dataset.project === "dasi";
        const hasVideo = button.dataset.project === "ovle";
        if (sectionGallery instanceof HTMLElement) {
          sectionGallery.hidden = !hasGallery;
          if (hasGallery) sectionGallery.dispatchEvent(new CustomEvent("projectchange", { detail: button.dataset.project }));
        }
        if (projectDasi instanceof HTMLElement) projectDasi.hidden = !hasDasi;
        if (projectOvle instanceof HTMLElement) projectOvle.hidden = !hasVideo;
        projectPlaceholder.hidden = hasGallery || hasDasi || hasVideo;
        projectPlaceholderTitle.textContent = hasGallery || hasDasi || hasVideo ? "" : button.dataset.projectName;
        projectSection.dispatchEvent(new Event("projectselectionchange", { bubbles: true }));
        updateOvleVideo();
        projectButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        projectSelector.style.setProperty("--active-project", String(index));
        if (lensMotion) lensMotion.cancel();
        if (!prefersReducedMotion.matches) {
          lensMotion = projectLensSurface.animate(
            [
              { transform: getComputedStyle(projectLensSurface).transform, easing: "ease-out" },
              { transform: "scale(1.12, 1.16)", offset: 0.18, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
              { transform: "scale(1)" },
            ],
            { duration: 480 },
          );
        }
      });
    });
  }
});

const fashionServiceCard = document.querySelector(".service-card.service-fashion");
if (fashionServiceCard instanceof HTMLElement) {
  const slideImages = [...fashionServiceCard.querySelectorAll(".service-fashion-slide")];
  const slideError = fashionServiceCard.querySelector(".service-fashion-slide-error");
  if (slideImages.length === 2 && slideError instanceof HTMLElement) {
    const slideFiles = ["1.png", "2.png", "3.png"];
    const slideDuration = 5000;
    let activeLayer = 0;
    let activeIndex = 0;
    let timer = 0;
    let sequence = 0;
    let cardVisible = false;

    const stopSlideshow = () => {
      sequence += 1;
      window.clearTimeout(timer);
      timer = 0;
    };
    const scheduleNextSlide = () => {
      stopSlideshow();
      if (!cardVisible || document.hidden || prefersReducedMotion.matches) return;
      const currentSequence = sequence;
      timer = window.setTimeout(() => {
        const nextIndex = (activeIndex + 1) % slideFiles.length;
        const nextLayer = (activeLayer + 1) % slideImages.length;
        const nextImage = slideImages[nextLayer];
        nextImage.classList.remove("is-active");
        nextImage.onload = () => {
          if (currentSequence !== sequence || !cardVisible) return;
          slideError.hidden = true;
          slideImages[activeLayer].classList.remove("is-active");
          nextImage.classList.add("is-active");
          activeLayer = nextLayer;
          activeIndex = nextIndex;
          scheduleNextSlide();
        };
        nextImage.onerror = () => {
          if (currentSequence !== sequence) return;
          console.error("패션 브랜딩 서비스 이미지를 불러올 수 없습니다:", nextImage.src);
          slideError.hidden = false;
        };
        nextImage.src = `assets/패션 브랜딩/${slideFiles[nextIndex]}`;
      }, slideDuration);
    };
    slideImages[0].addEventListener("error", () => {
      console.error("패션 브랜딩 서비스 이미지를 불러올 수 없습니다:", slideImages[0].src);
      slideError.hidden = false;
    });
    const visibilityObserver = new IntersectionObserver((entries) => {
      cardVisible = entries.some((entry) => entry.isIntersecting);
      scheduleNextSlide();
    });
    visibilityObserver.observe(fashionServiceCard);
    document.addEventListener("visibilitychange", scheduleNextSlide);
    prefersReducedMotion.addEventListener("change", scheduleNextSlide);
  }
}

if (siteHeader instanceof HTMLElement) {
  const darkSections = [...document.querySelectorAll(".project-dialog, .contact-section")];
  const updateHeaderContrast = () => {
    const headerCenter = siteHeader.getBoundingClientRect().height / 2;
    const overDarkSection = darkSections.some((section) => {
      const bounds = section.getBoundingClientRect();
      return bounds.top <= headerCenter && bounds.bottom > headerCenter
        && !section.querySelector(".project-dasi:not([hidden])");
    });
    siteHeader.classList.toggle("is-over-dark-work", overDarkSection);
  };
  window.addEventListener("scroll", updateHeaderContrast, { passive: true });
  window.addEventListener("resize", updateHeaderContrast, { passive: true });
  document.addEventListener("projectselectionchange", updateHeaderContrast);
  updateHeaderContrast();
}

const scrollStories = [...document.querySelectorAll(".work-card-story:not(.work-card-video)")].flatMap((card) => {
  const stage = card.querySelector(".work-story-stage");
  const details = card.querySelector(".work-details");
  return card instanceof HTMLElement && stage instanceof HTMLElement && details instanceof HTMLElement
    ? [{ card, stage, details, lastProgress: -1, lastDetailsHeight: -1 }]
    : [];
});

if (scrollStories.length) {
  let storyFrame = 0;
  const updateStory = () => {
    storyFrame = 0;
    const enabled = !prefersReducedMotion.matches && storyViewport.matches;
    for (const story of scrollStories) {
      story.card.classList.toggle("is-scroll-story", enabled);
    }

    const firstStoryBounds = scrollStories[0].card.getBoundingClientRect();
    const lastStoryBounds = scrollStories.at(-1).card.getBoundingClientRect();
    const firstStoryStart = window.scrollY + firstStoryBounds.top;
    const lastStoryEnd = window.scrollY + lastStoryBounds.bottom;
    const lastServiceCard = document.querySelector(".service-card:last-of-type");
    const snapTransitionStart = lastServiceCard instanceof HTMLElement
      ? window.scrollY
        + lastServiceCard.getBoundingClientRect().top
        - (Number.parseFloat(getComputedStyle(lastServiceCard).scrollMarginTop) || 0)
      : firstStoryStart - window.innerHeight;
    const storyScrollActive = window.scrollY >= snapTransitionStart && window.scrollY < lastStoryEnd;
    document.documentElement.classList.toggle("work-story-scroll-active", storyScrollActive);
    document.documentElement.classList.toggle(
      "mandatory-snap-active",
      !storyScrollActive && !prefersReducedMotion.matches,
    );

    for (const story of scrollStories) {
      if (!enabled) {
        story.lastProgress = -1;
        story.lastDetailsHeight = -1;
        continue;
      }

      const bounds = story.card.getBoundingClientRect();
      const stageHeight = story.stage.offsetHeight;
      const animationDistance = bounds.height - stageHeight;
      const progress = animationDistance > 0 ? Math.max(0, Math.min(1, -bounds.top / animationDistance)) : 0;
      const detailsHeight = story.details.offsetHeight;
      if (progress === story.lastProgress && detailsHeight === story.lastDetailsHeight) {
        continue;
      }
      story.lastProgress = progress;
      story.lastDetailsHeight = detailsHeight;
      const artStartWidth = wideStoryViewport.matches ? 72 : 68;
      const graphicScale = (0.82 + progress * 0.58) * (wideStoryViewport.matches ? 1.12 : 1);
      story.stage.style.setProperty("--story-art-width", `${artStartWidth + progress * (100 - artStartWidth)}%`);
      story.stage.style.setProperty("--story-art-gap", `${detailsHeight * (1 - progress)}px`);
      story.stage.style.setProperty("--story-details-opacity", String(Math.max(0, Math.min(1, (0.85 - progress) / 0.4))));
      story.stage.style.setProperty("--story-word-x", `${-18 + progress * 36}px`);
      story.stage.style.setProperty("--story-word-y", `${24 - progress * 24}px`);
      story.stage.style.setProperty("--story-word-scale", String(graphicScale));
      story.stage.style.setProperty("--story-line-angle", `${-30 + progress * 45}deg`);
      story.stage.style.setProperty("--story-line-scale", String(0.8 + progress * 0.45));
      story.stage.style.setProperty("--story-number-opacity", String(0.4 + progress * 0.6));
      story.stage.style.setProperty("--story-number-y", `${36 - progress * 36}px`);
      story.stage.style.setProperty("--story-details-y", `${20 - progress * 20}px`);
    }
  };
  const scheduleStoryUpdate = () => {
    if (!storyFrame) {
      storyFrame = window.requestAnimationFrame(updateStory);
    }
  };
  window.addEventListener("scroll", scheduleStoryUpdate, { passive: true });
  window.addEventListener("resize", scheduleStoryUpdate);
  prefersReducedMotion.addEventListener("change", scheduleStoryUpdate);
  storyViewport.addEventListener("change", scheduleStoryUpdate);
  updateStory();

  let scrollBudget = 0;
  let budgetTime = 0;
  let budgetDirection = 0;
  let touchPosition = null;

  const limitStoryScroll = (delta) => {
    if (prefersReducedMotion.matches || !storyViewport.matches || !delta) {
      return false;
    }

    const current = window.scrollY;
    const target = current + delta;
    const direction = Math.sign(delta);
    const boundaryTolerance = 1 / window.devicePixelRatio;
    let storyBoundary = null;
    const crossesStory = scrollStories.some(({ card }) => {
      const bounds = card.getBoundingClientRect();
      const start = current + bounds.top;
      const end = start + bounds.height;
      const overlapsStory = Math.max(current, target) > start && Math.min(current, target) < end;
      if (!overlapsStory) {
        return false;
      }

      if (direction > 0) {
        if (current < start && target > start && start - current > boundaryTolerance) {
          storyBoundary ??= start;
        } else if (current < end && target > end && end - current > boundaryTolerance) {
          storyBoundary ??= end;
        }
      } else if (current > end && target < end && current - end > boundaryTolerance) {
        storyBoundary ??= end;
      } else if (current > start && target < start && current - start > boundaryTolerance) {
        storyBoundary ??= start;
      }
      return true;
    });
    if (!crossesStory) {
      budgetTime = 0;
      return false;
    }

    const now = performance.now();
    // Limit a burst without blocking continued scrolling or a change of direction.
    const capacity = window.innerHeight * 0.6;
    if (!budgetTime || direction !== budgetDirection) {
      scrollBudget = capacity;
    } else {
      scrollBudget = Math.min(capacity, scrollBudget + (now - budgetTime) * window.innerHeight * 0.0007);
    }
    budgetTime = now;
    budgetDirection = direction;

    const distance = Math.min(
      Math.abs(delta),
      scrollBudget,
      storyBoundary === null ? Infinity : Math.abs(storyBoundary - current),
    );
    scrollBudget -= distance;
    if (distance > 0) {
      window.scrollTo({ top: current + direction * distance, behavior: "instant" });
    }
    return true;
  };

  window.addEventListener("wheel", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.cancelable) {
      return;
    }
    const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
    if (limitStoryScroll(event.deltaY * multiplier)) {
      event.preventDefault();
    }
  }, { passive: false });

  window.addEventListener("touchstart", (event) => {
    touchPosition = event.touches.length === 1
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
      : null;
  }, { passive: true });

  window.addEventListener("touchmove", (event) => {
    if (!touchPosition || event.touches.length !== 1) {
      touchPosition = null;
      return;
    }
    const touch = event.touches[0];
    const deltaX = touchPosition.x - touch.clientX;
    const deltaY = touchPosition.y - touch.clientY;
    touchPosition = { x: touch.clientX, y: touch.clientY };
    if (event.cancelable && Math.abs(deltaY) > Math.abs(deltaX) && limitStoryScroll(deltaY)) {
      event.preventDefault();
    }
  }, { passive: false });
}

const techTextStates = new Map();
const techTextVisibility = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const state = techTextStates.get(entry.target);
      if (state) {
        state.visible = entry.isIntersecting;
        if (!state.visible && !state.drag) {
          clearTechLetter(state);
        }
      }
    }
  }, { threshold: 0.1 })
  : null;

function clearTechLetter(state) {
  if (!state.active) {
    return;
  }
  state.active.classList.remove("tech-letter-active");
  state.active.removeAttribute("data-tech-label");
  state.active.querySelectorAll(".tech-outline, .tech-speck").forEach((decoration) => decoration.remove());
  state.active = null;
}

function selectTechLetter(state, letter) {
  if (state.active === letter || prefersReducedMotion.matches) {
    return;
  }
  clearTechLetter(state);

  const bounds = letter.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return;
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    console.warn("텍스트 효과에 필요한 캔버스를 사용할 수 없습니다.");
    return;
  }

  const padding = 6;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = bounds.width + padding * 2;
  const height = bounds.height + padding * 2;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  canvas.className = "tech-outline";
  canvas.setAttribute("aria-hidden", "true");

  const style = getComputedStyle(letter);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.textBaseline = "middle";
  context.strokeStyle = getComputedStyle(state.element).color;
  context.fillStyle = context.strokeStyle;
  context.lineWidth = 3;
  context.lineJoin = "round";
  context.setLineDash([4, 2]);
  const x = (width - context.measureText(letter.textContent).width) / 2;
  context.strokeText(letter.textContent, x, height / 2);
  context.setLineDash([]);
  context.globalCompositeOperation = "destination-out";
  context.fillText(letter.textContent, x, height / 2);

  const decorations = document.createDocumentFragment();
  decorations.append(canvas);
  for (let index = 0; index < 15; index += 1) {
    const speck = document.createElement("i");
    const angle = index * Math.PI * 2 / 15;
    const distance = 10 + (index % 3) * 5;
    speck.className = "tech-speck";
    speck.style.left = `calc(50% + ${Math.cos(angle) * (bounds.width / 2 + distance)}px)`;
    speck.style.top = `calc(50% + ${Math.sin(angle) * (bounds.height / 2 + distance)}px)`;
    speck.style.animationDelay = `${index * -0.13}s`;
    decorations.append(speck);
  }
  letter.append(decorations);
  letter.dataset.techLabel = `${letter.textContent} ${Math.round(bounds.width)} × ${Math.round(bounds.height)}`;
  letter.classList.add("tech-letter-active");
  state.active = letter;
}

function kickTechLetters(state, letter) {
  const letters = [...state.element.querySelectorAll(state.selector)];
  const index = letters.indexOf(letter);
  letters.forEach((neighbor, position) => {
    const distance = Math.abs(position - index);
    if (distance > 3) {
      return;
    }
    window.setTimeout(() => {
      if (prefersReducedMotion.matches) {
        return;
      }
      const height = 0.3 * Math.pow(0.62, distance);
      neighbor.animate([
        { translate: "0 0" },
        { translate: `0 -${height}em`, offset: 0.35 },
        { translate: `0 ${height * 0.2}em`, offset: 0.7 },
        { translate: "0 0" },
      ], { duration: 600, easing: "ease-out" });
    }, distance * 55);
  });
}

function enableTechText(element, selector) {
  if (prefersReducedMotion.matches) {
    return;
  }
  const state = { element, selector, active: null, drag: null, hovering: false, visible: false, sweepIndex: 0 };
  techTextStates.set(element, state);
  techTextVisibility?.observe(element);

  element.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || prefersReducedMotion.matches) {
      return;
    }
    state.hovering = true;
    if (state.drag && state.drag.pointerId === event.pointerId) {
      const x = Math.max(-120, Math.min(120, event.clientX - state.drag.x));
      const y = Math.max(-120, Math.min(120, event.clientY - state.drag.y));
      state.drag.letter.style.translate = `${x}px ${y}px`;
      state.drag.letter.dataset.techLabel = `${Math.round(x)}, ${Math.round(-y)}`;
      return;
    }
    const letter = event.target.closest(selector);
    if (letter && element.contains(letter)) {
      selectTechLetter(state, letter);
    }
  });

  element.addEventListener("pointerleave", () => {
    state.hovering = false;
    if (!state.drag) {
      clearTechLetter(state);
    }
  });

  element.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || prefersReducedMotion.matches) {
      return;
    }
    const letter = event.target.closest(selector);
    if (!letter || !element.contains(letter)) {
      return;
    }
    event.preventDefault();
    selectTechLetter(state, letter);
    state.drag = { letter, pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
    letter.classList.add("tech-letter-dragging");
    element.setPointerCapture(event.pointerId);
  });

  const finishDrag = (event) => {
    const drag = state.drag;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    state.drag = null;
    drag.letter.classList.remove("tech-letter-dragging");
    drag.letter.style.translate = "";
    const letterBounds = drag.letter.getBoundingClientRect();
    drag.letter.dataset.techLabel = `${drag.letter.textContent} ${Math.round(letterBounds.width)} × ${Math.round(letterBounds.height)}`;
    if (event.type === "pointerup" && performance.now() - drag.time < 450
      && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) {
      kickTechLetters(state, drag.letter);
    }
    if (element.hasPointerCapture(event.pointerId)) {
      element.releasePointerCapture(event.pointerId);
    }
    const bounds = element.getBoundingClientRect();
    state.hovering = event.clientX >= bounds.left && event.clientX <= bounds.right
      && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    if (!state.hovering || event.type === "pointercancel") {
      clearTechLetter(state);
    }
  };
  element.addEventListener("pointerup", finishDrag);
  element.addEventListener("pointercancel", finishDrag);
}

if (techTextVisibility && !prefersReducedMotion.matches) {
  prefersReducedMotion.addEventListener("change", (event) => {
    if (!event.matches) {
      return;
    }
    for (const state of techTextStates.values()) {
      if (state.drag) {
        state.drag.letter.classList.remove("tech-letter-dragging");
        state.drag.letter.style.translate = "";
        if (state.element.hasPointerCapture(state.drag.pointerId)) {
          state.element.releasePointerCapture(state.drag.pointerId);
        }
        state.drag = null;
      }
      clearTechLetter(state);
    }
  });

  window.setInterval(() => {
    for (const state of techTextStates.values()) {
      if (document.hidden || prefersReducedMotion.matches || !state.visible || state.hovering || state.drag) {
        continue;
      }
      const letters = state.element.querySelectorAll(state.selector);
      if (letters.length) {
        selectTechLetter(state, letters[state.sweepIndex % letters.length]);
        state.sweepIndex += 1;
      }
    }
  }, 800);
}

if ("IntersectionObserver" in window && !prefersReducedMotion.matches) {
  const colorObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle("section-color-active", entry.isIntersecting);
    }
  }, { rootMargin: "-30% 0px -30% 0px" });

  document.querySelectorAll(
    ".intro-band, .services > .section-heading, .service-card, .work-heading, .work-card, .recognition, .history-section, .contact-section",
  ).forEach((section) => {
    section.classList.add("section-color-transition");
    colorObserver.observe(section);
  });

  const sectionObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("section-entered");
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -12% 0px" });

  document.querySelectorAll(
    "main > section:not(.hero):not(.services):not(.work-section), .services > .section-heading, .service-card, .work-heading",
  ).forEach((section) => {
    sectionObserver.observe(section);
  });

  const workCardObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle("section-entered", entry.isIntersecting);
    }
  }, { threshold: 0.15 });

  document.querySelectorAll(".work-card").forEach((section) => {
    workCardObserver.observe(section);
  });

  const textObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue;
      }

      const element = entry.target;
      if (element.matches("h2, h3")) {
        if (!element.hasAttribute("aria-label")) {
          element.setAttribute("aria-label", element.innerText.replace(/\s+/gu, " ").trim());
        }
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) {
          textNodes.push(walker.currentNode);
        }

        const segmenter = typeof Intl.Segmenter === "function"
          ? new Intl.Segmenter(document.documentElement.lang, { granularity: "grapheme" })
          : null;
        const characters = textNodes.map((node) => segmenter
          ? Array.from(segmenter.segment(node.textContent), (part) => part.segment)
          : Array.from(node.textContent));
        const count = characters.flat().filter((character) => !/\s/u.test(character)).length;
        const delay = Math.min(0.035, 0.8 / Math.max(1, count - 1));
        let index = 0;

        textNodes.forEach((node, nodeIndex) => {
          const fragment = document.createDocumentFragment();
          for (const character of characters[nodeIndex]) {
            if (/\s/u.test(character)) {
              fragment.append(document.createTextNode(character));
            } else {
              const letter = document.createElement("span");
              letter.className = "scroll-tech-letter";
              letter.setAttribute("aria-hidden", "true");
              letter.style.setProperty("--letter-delay", `${index * delay + nodeIndex * 0.16}s`);
              letter.textContent = character;
              fragment.append(letter);
              index += 1;
            }
          }
          node.replaceWith(fragment);
        });
        if (element.closest(".service-type-design")) {
          enableTechText(element, ".scroll-tech-letter");
        }
      }

      element.classList.add("text-entered");
      observer.unobserve(element);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.15 });

  document.querySelectorAll("main h2, main h3, main p, main li, .work-details > span, .timeline-row > span").forEach((text) => {
    if (!text.closest(".project-dialog")) {
      textObserver.observe(text);
    }
  });
}

for (const specimen of typeSpecimens) {
  if (!(specimen instanceof HTMLButtonElement)) {
    continue;
  }

  const text = specimen.dataset.techText?.trim();
  const word = specimen.querySelector(".type-specimen-word");

  if (!text || !(word instanceof HTMLElement)) {
    continue;
  }

  const getNumber = (name, fallback) => {
    const value = Number.parseFloat(specimen.dataset[name] ?? "");
    return Number.isFinite(value) ? value : fallback;
  };
  const characters = Array.from(text);
  const revealDuration = Math.max(0, getNumber("introDuration", 2)) * 1000;
  const letterDuration = revealDuration / characters.length;
  const fontWeight = Math.min(900, Math.max(100, getNumber("fontWeight", 600)));
  const fontSize = Math.max(24, getNumber("fontSize", 150));
  const dashLength = Math.max(1, getNumber("dashLength", 4));
  const dashGap = Math.max(0, getNumber("dashGap", 2));
  const speckCount = Math.min(60, Math.max(0, Math.floor(getNumber("specks", 15))));

  specimen.style.setProperty("--tech-font-weight", String(fontWeight));
  specimen.style.setProperty("--tech-font-size", `${fontSize}px`);
  specimen.style.setProperty("--dash-length", `${dashLength}px`);
  specimen.style.setProperty("--dash-gap", `${dashGap}px`);

  word.replaceChildren();
  characters.forEach((character, index) => {
    const letter = document.createElement("span");
    letter.className = "type-specimen-letter";
    letter.textContent = character;
    letter.style.setProperty("--letter-delay", `${(revealDuration * index) / characters.length}ms`);
    letter.style.setProperty("--letter-duration", `${letterDuration}ms`);
    word.append(letter);
  });
  enableTechText(word, ".type-specimen-letter");

  for (let index = 0; index < speckCount; index += 1) {
    const angle = (index / speckCount) * Math.PI * 2;
    const speck = document.createElement("span");
    const radiusX = 22 + (index % 3) * 7;
    const radiusY = 24 + (index % 4) * 6;

    speck.className = "type-specimen-speck";
    speck.setAttribute("aria-hidden", "true");
    speck.style.left = `${50 + Math.cos(angle) * radiusX}%`;
    speck.style.top = `${50 + Math.sin(angle) * radiusY}%`;
    speck.style.setProperty("--kick-x", `${Math.round(Math.cos(angle) * 22)}px`);
    speck.style.setProperty("--kick-y", `${Math.round(Math.sin(angle) * 22)}px`);
    speck.style.setProperty("--speck-delay", `${(index % 5) * 18}ms`);
    specimen.append(speck);
  }

  const reveal = () => {
    specimen.classList.add("is-ready");

    if (!prefersReducedMotion.matches && specimen.dataset.reveal === "letter" && revealDuration > 0) {
      specimen.classList.add("is-revealing");
    }
  };

  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
    reveal();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(specimen);
  }

  if (specimen.hasAttribute("data-click-kick")) {
    let kickTimeout = 0;

    specimen.addEventListener("click", () => {
      window.clearTimeout(kickTimeout);
      specimen.classList.remove("is-kicking");
      void specimen.offsetWidth;
      specimen.classList.add("is-kicking");
      kickTimeout = window.setTimeout(() => specimen.classList.remove("is-kicking"), 700);

      if (!prefersReducedMotion.matches && specimen.dataset.reveal === "letter" && revealDuration > 0) {
        specimen.classList.remove("is-revealing");
        void specimen.offsetWidth;
        specimen.classList.add("is-ready", "is-revealing");
      }
    });
  }
}

const typefaceTester = document.querySelector("[data-typeface-tester]");
if (typefaceTester instanceof HTMLElement) {
  const typefaceInput = typefaceTester.querySelector("[data-typeface-input]");
  const typefaceStage = typefaceTester.querySelector("[data-typeface-stage]");
  const fontButtons = [...typefaceTester.querySelectorAll(".typeface-font-picker button[data-typeface-font]")];

  if (!(typefaceInput instanceof HTMLTextAreaElement)
    || !(typefaceStage instanceof HTMLElement)
    || fontButtons.length !== 2
    || fontButtons.some((button) => !(button instanceof HTMLButtonElement))) {
    console.error("서체 선택과 입력에 필요한 요소를 찾을 수 없습니다.");
  } else {
    fontButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const font = button.dataset.typefaceFont;
        if (font !== "eimma" && font !== "eumnae") {
          return;
        }
        typefaceTester.dataset.typefaceFont = font;
        typefaceStage.dataset.typefaceFont = font;
        fontButtons.forEach((fontButton) => {
          if (fontButton instanceof HTMLButtonElement) {
            fontButton.setAttribute("aria-pressed", String(fontButton === button));
          }
        });
        typefaceInput.focus();
      });
    });
  }
}
