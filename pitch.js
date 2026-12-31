(() => {
  const deck = document.querySelector("#deck");
  const slides = [...deck.querySelectorAll(".pitch-slide")];
  const footer = document.querySelector(".pitch-footer");
  const previous = document.querySelector("#deck-prev");
  const next = document.querySelector("#deck-next");
  const count = document.querySelector("#deck-count");
  const jump = document.querySelector("#deck-jump");
  const play = document.querySelector("#deck-play");
  const fullscreen = document.querySelector("#deck-fullscreen");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let active = -1;
  let destination = null;
  let playback = null;
  let updatePending = false;
  let trackedWidth = 0;
  let lastWheelTime = -Infinity;
  let wheelScrollsContent = false;
  let wheelMoved = false;
  let wheelDistance = 0;

  const number = (value) => String(value).padStart(2, "0");
  const slideForHash = () => slides.findIndex((slide) => "#" + slide.id === location.hash);

  slides.forEach((slide, index) => {
    jump.add(new Option(number(index + 1) + " " + slide.dataset.label, index));
  });

  function setPlayback(enabled) {
    clearInterval(playback);
    playback = enabled ? setInterval(() => goTo(active + 1), 8000) : null;
    play.setAttribute("aria-pressed", String(enabled));
    play.textContent = enabled ? "자동재생 정지" : "자동재생 시작";
    count.setAttribute("aria-live", enabled ? "off" : "polite");
  }

  function render(index) {
    if (active === index) return;
    if (slides[active]?.contains(document.activeElement)) deck.focus({preventScroll: true});
    active = index;
    slides.forEach((slide, position) => {
      slide.inert = position !== index;
      slide.classList.toggle("is-current", position === index);
    });
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    count.textContent = number(index + 1) + " / " + number(slides.length);
    jump.value = index;
    footer.style.setProperty("--deck-progress", (index + 1) / slides.length);
    if (next.disabled && playback !== null) setPlayback(false);
    if (location.hash !== "#" + slides[index].id && (location.hash || index > 0)) {
      history.replaceState(history.state, "", "#" + slides[index].id);
    }
  }

  function goTo(index, animate = true) {
    const bounded = Math.max(0, Math.min(slides.length - 1, index));
    destination = bounded;
    deck.scrollTo({
      left: bounded * deck.clientWidth,
      behavior: animate && !reducedMotion.matches ? "smooth" : "auto"
    });
    if (!animate || reducedMotion.matches) {
      destination = null;
      render(bounded);
    }
  }

  function move(distance) {
    setPlayback(false);
    goTo((destination ?? active) + distance);
  }

  deck.addEventListener("scroll", () => {
    if (updatePending) return;
    updatePending = true;
    requestAnimationFrame(() => {
      updatePending = false;
      if (!deck.clientWidth) return;
      const index = Math.max(0, Math.min(slides.length - 1, Math.round(deck.scrollLeft / deck.clientWidth)));
      if (index === destination) destination = null;
      render(index);
    });
  }, {passive: true});
  for (const eventName of ["touchstart", "pointerdown"]) {
    deck.addEventListener(eventName, () => {
      destination = null;
      if (playback !== null) setPlayback(false);
    }, {passive: true});
  }
  deck.addEventListener("wheel", (event) => {
    if (event.ctrlKey || event.metaKey) return;

    const unit = event.deltaMode;
    const vertical = !event.shiftKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX);
    const delta = vertical ? event.deltaY : event.deltaX || event.deltaY;
    if (!delta) return;

    if (event.timeStamp - lastWheelTime > 180) {
      const slide = slides[active];
      wheelScrollsContent = vertical && (delta < 0
        ? slide.scrollTop > 1
        : slide.scrollTop + slide.clientHeight < slide.scrollHeight - 1);
      wheelMoved = false;
      wheelDistance = 0;
    }
    lastWheelTime = event.timeStamp;
    if (playback !== null) setPlayback(false);
    if (wheelScrollsContent && vertical) return;

    event.preventDefault();
    if (wheelScrollsContent || wheelMoved) return;
    wheelDistance += delta * (unit === 1 ? 16 : unit === 2 ? deck.clientWidth : 1);
    if (Math.abs(wheelDistance) < 24) return;

    // One transition per wheel gesture, including its momentum events.
    wheelMoved = true;
    move(Math.sign(wheelDistance));
  }, {passive: false});
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  jump.addEventListener("change", () => {
    setPlayback(false);
    goTo(Number(jump.value));
  });
  play.addEventListener("click", () => {
    if (playback !== null) {
      setPlayback(false);
    } else {
      if (active === slides.length - 1) goTo(0);
      setPlayback(true);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest("select,input,textarea,[contenteditable]")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setPlayback(false);
      goTo(event.key === "Home" ? 0 : slides.length - 1);
    }
  });
  addEventListener("hashchange", () => {
    const index = slideForHash();
    if (index < 0) return;
    setPlayback(false);
    goTo(index, false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playback !== null) setPlayback(false);
  });

  if (!document.fullscreenEnabled) {
    fullscreen.hidden = true;
  } else {
    fullscreen.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        fullscreen.hidden = true;
      }
    });
    document.addEventListener("fullscreenchange", () => {
      fullscreen.textContent = document.fullscreenElement ? "전체화면 종료" : "전체화면";
    });
  }

  document.body.classList.add("pitch-ready");
  footer.hidden = false;
  goTo(Math.max(0, slideForHash()), false);
  trackedWidth = deck.clientWidth;
  new ResizeObserver(() => {
    if (trackedWidth === deck.clientWidth) return;
    trackedWidth = deck.clientWidth;
    goTo(destination ?? active, false);
  }).observe(deck);
})();
