(() => {
  const steps = [
    {title: "PATTERN.", file: "pattern", alt: "차콜 원단 위에 놓인 종이 패턴과 재단 가위", description: "기존 패턴을 펼치고 절개선을 옮겨 각 패널의 폭과 길이를 다시 잡습니다."},
    {title: "STITCH.", file: "stitch", alt: "산업용 재봉틀 옆에서 검정 원단에 밝은 실로 가봉하는 손", description: "패널을 가봉하며 당김을 살피고, 겉으로 드러낼 시접의 방향을 결정합니다."},
    {title: "DRAPE.", file: "drape", alt: "인체 모형에 비대칭 블랙 재킷을 입혀 여밈을 맞춰보는 작업", description: "인체 모형 위에서 옷의 중심을 조금씩 옮겨 보고, 겹이 자연스럽게 떨어지는 지점을 찾습니다."}
  ];
  const section = document.querySelector("#process");
  const frame = section.querySelector(".process-frame");
  const image = section.querySelector("#process-image");
  const caption = section.querySelector("#process-caption");
  const play = section.querySelector("#process-play");
  const buttons = [...section.querySelectorAll("[data-process-step]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let active = 0;
  let imageRequest = 0;
  let timer;
  let swipe;
  let transition;

  function showStep(index, direction) {
    active = (index + steps.length) % steps.length;
    const next = steps[active];
    const request = ++imageRequest;
    const preload = new Image();
    preload.src = "assets/process-" + next.file + ".jpg";
    preload.decode().then(() => {
      if (request !== imageRequest) return;
      image.src = preload.src;
      image.alt = next.alt;
      section.querySelector("#process-number").textContent = "0" + (active + 1) + " / 0" + steps.length;
      section.querySelector("#process-step").textContent = next.title;
      section.querySelector("#process-description").textContent = next.description;
      buttons.forEach((button, position) => button.setAttribute("aria-pressed", String(active === position)));
      transition?.cancel();
      if (!reducedMotion.matches) {
        transition = image.animate([
          {clipPath: direction > 0 ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)", opacity: .7},
          {clipPath: "inset(0 0 0 0)", opacity: 1}
        ], {duration: 400, easing: "cubic-bezier(.215,.61,.355,1)"});
      }
    }).catch(() => {
      if (request === imageRequest) active = buttons.findIndex((button) => button.getAttribute("aria-pressed") === "true");
    });
  }

  function setPlayback(enabled) {
    clearInterval(timer);
    timer = enabled ? setInterval(() => showStep(active + 1, 1), 5000) : undefined;
    play.setAttribute("aria-pressed", String(enabled));
    caption.setAttribute("aria-live", enabled ? "off" : "polite");
  }

  function move(direction) {
    setPlayback(false);
    showStep(active + direction, direction);
  }

  play.addEventListener("click", () => setPlayback(!timer));
  section.querySelectorAll("[data-process-move]").forEach((button) => {
    button.addEventListener("click", () => move(Number(button.dataset.processMove)));
  });
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    setPlayback(false);
    if (index !== active) showStep(index, index > active ? 1 : -1);
  }));
  frame.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    move(event.key === "ArrowDown" ? 1 : -1);
  });
  frame.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.pointerType !== "touch") return;
    swipe = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  frame.addEventListener("pointercancel", () => { swipe = undefined; });
  frame.addEventListener("pointerup", (event) => {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(y) > 38 && Math.abs(y) > Math.abs(x) * 1.4) move(y < 0 ? 1 : -1);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPlayback(false);
  });
})();
