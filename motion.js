(() => {
  const {gsap, ScrollTrigger} = window;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add({
    motion: "(prefers-reduced-motion: no-preference)",
    wide: "(min-width: 781px) and (min-height: 580px)",
    pointer: "(hover: hover) and (pointer: fine)"
  }, (context) => {
    const {conditions} = context;
    if (!conditions.motion) return;

    document.documentElement.classList.add("motion-active");
    gsap.fromTo(".scroll-progress", {scaleX: 0}, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {start: 0, end: "max", scrub: true}
    });

    function popIn(target, trigger) {
      gsap.fromTo(target, {y: 37, opacity: .25}, {
        y: 0,
        opacity: 1,
        ease: "back.out(1.9)",
        duration: .66,
        stagger: .095,
        scrollTrigger: {trigger, start: "top 94%", once: true}
      });
    }

    const titleRuns = [];
    const segmenter = Intl.Segmenter ? new Intl.Segmenter(document.documentElement.lang, {granularity: "grapheme"}) : null;

    function typeTitle(heading, timeline, start) {
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => /\S/.test(node.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
      });
      const nodes = [];
      const letters = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const run = document.createElement("span");
        const graphemes = segmenter
          ? Array.from(segmenter.segment(node.data), ({segment}) => segment)
          : Array.from(node.data);
        for (const grapheme of graphemes) {
          if (/\s/.test(grapheme)) {
            run.append(grapheme);
            continue;
          }
          const letter = document.createElement("span");
          letter.textContent = grapheme;
          run.append(letter);
          letters.push(letter);
        }
        titleRuns.push({run, node});
        node.replaceWith(run);
      }
      if (!letters.length) return;
      const typing = {opacity: 1, duration: .012, ease: "none", stagger: {amount: Math.min(.77, letters.length * .034)}};
      if (timeline) {
        timeline.fromTo(letters, {opacity: 0}, {...typing, stagger: {amount: .29}}, start);
      } else {
        gsap.fromTo(letters, {opacity: 0}, {
          ...typing, scrollTrigger: {trigger: heading, start: "top 90%", once: true}
        });
      }
    }

    document.querySelectorAll("main h1, main h2.display:not(.campaign-copy h2)").forEach((heading) => typeTitle(heading));
    for (const block of document.querySelectorAll(
      ".manifest-copy p, .motion-object, .shop-heading p, .look-heading p, .look-frame, .portfolio .section-head p, .studies, .study-preview, .about-grid > :last-child, .subhero-copy p, .subhero-media, .principles, .process-layout, .paper-hero p, .paper-content section, .paper-photo"
    )) {
      if (!block.getClientRects().length) continue;
      const children = block.matches(".process-layout") ? block.children : block;
      popIn(children, block);
    }
    const essay = document.querySelector("main.essay");
    if (essay) {
      essay.querySelectorAll("h2").forEach(heading => typeTitle(heading));
      essay.querySelectorAll(".lead p, .lead h3, .identity .button, .reference-actions, figcaption, .endnote .button, section > span, .inside-note > span").forEach(block => {
        if (block.tagName === "SPAN") block.style.display = "inline-block";
        popIn(block, block);
      });
      essay.querySelectorAll("figure img, figure svg").forEach(visual => {
        gsap.fromTo(visual, {
          clipPath: "polygon(0 0, 8% 0, 0 100%, 0 100%)", opacity: .35
        }, {
          clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)", opacity: 1,
          duration: .95, ease: "power3.out", clearProps: "clipPath,opacity",
          scrollTrigger: { trigger: visual, start: "top 91%", once: true }
        });
      });
    }

    const products = document.querySelector(".products");
    if (products && products.children.length) popIn(products.children, products);

    for (const frame of conditions.wide ? document.querySelectorAll("[data-scroll-frame]") : []) {
      gsap.fromTo(frame.querySelector("img"), {scale: 1.18, yPercent: -6}, {
        scale: 1.18,
        yPercent: 6,
        ease: "none",
        scrollTrigger: {trigger: frame, start: "top bottom", end: "bottom top", scrub: .65}
      });
    }

    for (const section of document.querySelectorAll("[data-texture]")) {
      gsap.fromTo(section, {"--texture-shift": "-7%"}, {
        "--texture-shift": "7%",
        ease: "none",
        scrollTrigger: {trigger: section, start: "top bottom", end: "bottom top", scrub: .6}
      });
    }

    const studyPreview = document.querySelector(".study-preview");
    const studies = document.querySelector(".studies");
    const refreshStudies = () => ScrollTrigger.refresh(true);
    studies?.addEventListener("toggle", refreshStudies, true);
    context.add("changeStudy", () => {
      const image = studyPreview.querySelector(".study-image[aria-hidden=false]");
      gsap.fromTo(image, {clipPath: "polygon(0 0, 78% 0, 60% 100%, 0 100%)"}, {
        clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
        duration: .58,
        ease: "power3.out",
        overwrite: "auto"
      });
    });
    studyPreview?.addEventListener("studychange", context.changeStudy);

    const hero = document.querySelector(".hero");
    const cleanupCampaign = hero && animateCampaign(context, hero, typeTitle);
    return () => {
      document.documentElement.classList.remove("motion-active");
      studyPreview?.removeEventListener("studychange", context.changeStudy);
      studies?.removeEventListener("toggle", refreshStudies, true);
      if (cleanupCampaign) cleanupCampaign();
      for (const {run, node} of titleRuns) run.replaceWith(node);
    };
  });

  function animateCampaign(context, hero, typeTitle) {
    const {conditions} = context;
    const header = document.querySelector(".header");
    const campaign = hero.parentElement;
    const original = hero.querySelector(".hero-media");
    const cards = [...hero.querySelectorAll(".campaign-card")];
    const frames = [original, ...cards];
    const frameCount = hero.querySelector("#campaign-index");
    const overlay = hero.querySelector(".campaign-overlays");
    const captions = cards.map((card) => card.querySelector(".campaign-copy").cloneNode(true));
    overlay.replaceChildren(...captions);
    const initialMask = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
    const finalMask = conditions.wide
      ? "polygon(8% 7%, 98% 0%, 100% 93%, 12% 100%)"
      : "polygon(4% 5%, 100% 0%, 97% 97%, 6% 100%)";

    campaign.style.setProperty("--campaign-count", cards.length);
    const timeline = gsap.timeline({
      defaults: {ease: "none"},
      scrollTrigger: {
        trigger: campaign,
        start: () => {
          const pinTop = Math.min(header.offsetHeight, innerHeight - hero.offsetHeight);
          hero.style.setProperty("--campaign-pin-top", pinTop + "px");
          return Math.max(0, campaign.getBoundingClientRect().top + scrollY - pinTop);
        },
        end: () => "+=" + Math.max(1, campaign.offsetHeight - hero.offsetHeight),
        scrub: true,
        invalidateOnRefresh: true
      }
    });

    timeline
      .fromTo(original, {clipPath: initialMask}, {clipPath: finalMask, duration: .84}, 0)
      .fromTo(".hero-photo", {scale: 1}, {scale: conditions.wide ? 1.14 : 1.08, yPercent: 3, duration: .84}, 0)
      .to(".hero h1 > span:last-child", {xPercent: conditions.wide ? 7 : 4, duration: .71}, .15)
      .to(".hero-grid", {opacity: .28, duration: .8}, .2);

    cards.forEach((card, index) => {
      const start = index + .54;
      const outgoing = frames[index];
      const previousCopy = index === 0 ? hero.querySelector(".hero-copy") : captions[index - 1];
      timeline
        .set(card, {visibility: "visible"}, start)
        .fromTo(card, {
          yPercent: 102,
          rotationX: conditions.wide ? 32 : 23,
          scale: .95,
          transformPerspective: 1200
        }, {
          yPercent: 0,
          rotationX: 0,
          scale: 1,
          duration: .76,
          ease: "power2.out"
        }, start)
        .to(outgoing, {scale: 1.035, yPercent: -3, duration: .63, ease: "power1.out"}, start)
        .to(previousCopy, {autoAlpha: 0, y: -22, duration: .38, ease: "power2.in"}, start)
        .fromTo(captions[index], {autoAlpha: 0, y: 30}, {
          autoAlpha: 1, y: 0, duration: .39, ease: "power2.out"
        }, start + .42)
        .set(outgoing, {visibility: "hidden"}, start + .77);
      typeTitle(captions[index].querySelector("h2"), timeline, start + .46);
    });
    timeline.to(".hero-grid", {opacity: .18, duration: .34}, cards.length + .4);

    let activeFrame = -1;
    function updateFrame() {
      const frame = Math.min(cards.length, Math.floor(timeline.time() + .02));
      if (frame === activeFrame) return;
      activeFrame = frame;
      hero.dataset.frame = String(frame + 1);
      frameCount.textContent = String(frame + 1).padStart(2, "0");
    }
    timeline.eventCallback("onUpdate", updateFrame);
    updateFrame();

    const hardware = document.querySelector(".motion-object");
    gsap.fromTo(hardware.querySelector("img"), {rotation: -21, rotationY: -30, scale: .84}, {
      rotation: 30,
      rotationY: 29,
      scale: 1.04,
      ease: "none",
      scrollTrigger: {trigger: hardware, start: "top bottom", end: "bottom top", scrub: .55}
    });
    gsap.fromTo(".drafting", {rotation: -8, scale: .93}, {
      rotation: 7,
      scale: 1.01,
      ease: "none",
      scrollTrigger: {trigger: hardware, start: "top bottom", end: "bottom top", scrub: .55}
    });

    gsap.fromTo(".look-heading", {x: 20, opacity: .65}, {
      x: 0,
      opacity: 1,
      ease: "power2.out",
      scrollTrigger: {trigger: ".look-layout", start: "top 92%", end: "top 51%", scrub: .45}
    });
    if (conditions.wide) {
      gsap.fromTo(".look-frame", {clipPath: "inset(4% 7% 8% 7%)"}, {
        clipPath: "inset(0% 0% 0% 0%)",
        ease: "none",
        scrollTrigger: {trigger: ".look-frame", start: "top bottom", end: "top 57%", scrub: .3}
      });
    }

    const lookImage = document.querySelector("#look-image");
    context.add("changeLook", ({detail}) => {
      if (!conditions.wide) ScrollTrigger.refresh(true);
      const from = detail.direction > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)";
      const lookPanels = lookImage.parentElement.querySelectorAll("img:not([hidden])");
      gsap.fromTo(lookPanels, {clipPath: from, scale: conditions.wide ? 1.045 : 1}, {
        clipPath: "inset(0% 0% 0% 0%)",
        scale: 1,
        duration: .54,
        stagger: .085,
        ease: "power3.out",
        overwrite: true
      });
      gsap.fromTo("#look-caption", {y: 7, opacity: .55}, {
        y: 0, opacity: 1, duration: .4, ease: "power2.out", overwrite: true
      });
    });
    const changeLook = context.changeLook;
    lookImage.addEventListener("lookchange", changeLook);

    const tiltX = conditions.pointer && gsap.quickTo(hardware, "rotationX", {duration: .45, ease: "power3"});
    const tiltY = conditions.pointer && gsap.quickTo(hardware, "rotationY", {duration: .45, ease: "power3"});
    const tiltHardware = (event) => {
      const bounds = hardware.getBoundingClientRect();
      tiltX((.5 - (event.clientY - bounds.top) / bounds.height) * 14);
      tiltY(((event.clientX - bounds.left) / bounds.width - .5) * 20);
    };
    const resetHardware = () => { tiltX(0); tiltY(0); };
    if (conditions.pointer) {
      gsap.set(hardware, {transformPerspective: 850});
      hardware.addEventListener("pointermove", tiltHardware);
      hardware.addEventListener("pointerleave", resetHardware);
    }

    return () => {
      campaign.style.removeProperty("--campaign-count");
      hero.style.removeProperty("--campaign-pin-top");
      delete hero.dataset.frame;
      frameCount.textContent = "01";
      overlay.replaceChildren();
      lookImage.removeEventListener("lookchange", changeLook);
      hardware.removeEventListener("pointermove", tiltHardware);
      hardware.removeEventListener("pointerleave", resetHardware);
    };
  }

  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
