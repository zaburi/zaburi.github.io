const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
if (window.Lenis) {
  let scrolling;
  const updateScrolling = () => {
    if (reducedMotion.matches) {
      scrolling?.destroy();
      scrolling = undefined;
      return;
    }
    scrolling ??= new window.Lenis({
      autoRaf: true,
      prevent: element => element.matches(".screen-viewport, .guide-messages, .preview-dialog"),
    });
  };
  updateScrolling();
  reducedMotion.addEventListener("change", updateScrolling);
}
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
const letterFlip = [
  { transform: "perspective(120px) rotateX(0deg)", opacity: 1 },
  { transform: "perspective(120px) rotateX(-88deg) translateY(-.09em)", opacity: 0.2, offset: 0.48 },
  { transform: "perspective(120px) rotateX(88deg) translateY(.09em)", opacity: 0.2, offset: 0.52 },
  { transform: "perspective(120px) rotateX(0deg)", opacity: 1 },
];

for (const label of document.querySelectorAll("[data-flip]")) {
  const control = label.closest("a, button");
  if (!control) continue;

  const text = label.textContent.trim();
  const accessible = document.createElement("span");
  accessible.className = "visually-hidden";
  accessible.textContent = text;
  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  const letters = [];

  for (const word of text.split(/(\s+)/)) {
    if (/^\s+$/.test(word)) {
      visual.append(word);
      continue;
    }

    const group = document.createElement("span");
    group.className = "flip-word";
    const characters = segmenter ? Array.from(segmenter.segment(word), part => part.segment) : Array.from(word);
    for (const character of characters) {
      const letter = document.createElement("span");
      letter.className = "flip-char";
      letter.textContent = character;
      letters.push(letter);
      group.append(letter);
    }
    visual.append(group);
  }

  label.replaceChildren(accessible, visual);
  let animations = [];
  const runFlip = () => {
    if (reducedMotion.matches || !Element.prototype.animate) return;
    animations.forEach(animation => animation.cancel());
    animations = [...letters].reverse().map((letter, index) => letter.animate(letterFlip, {
      duration: 350,
      delay: Math.min(index * 27, 480),
      easing: "linear",
    }));
  };

  control.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") runFlip();
  });
  control.addEventListener("focus", () => {
    if (control.matches(":focus-visible")) runFlip();
  });
}

const masthead = document.querySelector(".masthead");
const mainNavigation = masthead?.querySelector(".masthead-nav");
const menuToggle = masthead?.querySelector(".menu-toggle");

if (mainNavigation && menuToggle) {
  const setMenu = open => {
    mainNavigation.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  };

  menuToggle.addEventListener("click", () => setMenu(!mainNavigation.classList.contains("is-open")));
  masthead.addEventListener("click", event => {
    if (event.target.closest(".masthead-nav a, .masthead-contact")) setMenu(false);
  });
  document.addEventListener("pointerdown", event => {
    if (!masthead.contains(event.target)) setMenu(false);
  });
  masthead.addEventListener("keydown", event => {
    if (event.key === "Escape" && mainNavigation.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  matchMedia("(max-width: 840px)").addEventListener("change", () => setMenu(false));
}

const guide = document.querySelector("[data-guide]");
if (guide) {
  const toggle = guide.querySelector(".portrait-guide-toggle");
  const panel = guide.querySelector(".portrait-guide-panel");
  const input = guide.querySelector("input");
  const result = guide.querySelector(".guide-result");
  const topics = [
    { terms: /otapp|travel|tickets?|mov(i|ie)|events?|cargo|flights?|bus(es)?/i, url: "otapp.html", label: "Otapp", detail: "Travel, booking, and entertainment." },
    { terms: /rafikii|payments?|propert(y|ies)|tenant|rent|merchant|gateway/i, url: "rafikii.html", label: "Rafikii", detail: "Property management and payments." },
    { terms: /contact|email|availability|available|hire|book|rates?/i, url: "#contact", label: "Get in touch", detail: "Contact me about a project." },
    { terms: /work|projects?|design|portfolio|screens?/i, url: "#works", label: "Selected work", detail: "Browse my product design work." },
  ];

  const setGuide = (open, restoreFocus = false) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) input.focus({ preventScroll: true });
    else if (restoreFocus) toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener("click", () => setGuide(panel.hidden));
  guide.querySelector(".guide-close").addEventListener("click", () => setGuide(false, true));
  guide.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) setGuide(false, true);
  });
  document.addEventListener("pointerdown", event => {
    if (!panel.hidden && !guide.contains(event.target)) setGuide(false);
  });
  panel.addEventListener("click", event => {
    if (event.target.closest("a")) setGuide(false);
  });
  guide.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    const topic = topics.find(entry => entry.terms.test(input.value));
    if (topic) {
      const link = document.createElement("a");
      link.href = topic.url;
      link.textContent = topic.label;
      result.replaceChildren(link, " · " + topic.detail);
    } else {
      result.textContent = "Try a project name or ask how to get in touch.";
    }
    result.hidden = false;
  });
}

const landmarks = [...document.querySelectorAll(".masthead-nav [data-section]")]
  .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
  .filter(landmark => landmark.section);
const lightSurfaces = [...document.querySelectorAll(".contact, .case-light, .design-interlude")];
const interlude = document.querySelector("[data-interlude]");

if (landmarks.length || lightSurfaces.length || interlude) {
  const contact = document.getElementById("contact");
  let activeLink;
  let pendingFrame = 0;

  const updateScroll = () => {
    pendingFrame = 0;
    const viewport = document.documentElement.clientHeight;
    const midpoint = (masthead?.offsetHeight || 0) * .5;

    if (masthead) {
      masthead.classList.toggle("on-light", lightSurfaces.some(surface => {
        const bounds = surface.getBoundingClientRect();
        return bounds.top <= midpoint && bounds.bottom > midpoint;
      }));
    }

    let nearestTop = -Infinity;
    let nextLink;
    for (const { link, section } of landmarks) {
      const top = section.getBoundingClientRect().top;
      if (top <= viewport * .34 && top >= nearestTop) {
        nearestTop = top;
        nextLink = link;
      }
    }
    if (contact && contact.getBoundingClientRect().top <= viewport * .34) nextLink = null;
    if (nextLink !== activeLink) {
      landmarks.forEach(({ link }) => {
        if (link === nextLink) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      activeLink = nextLink;
    }

    if (interlude && !reducedMotion.matches) {
      const bounds = interlude.getBoundingClientRect();
      if (bounds.top < viewport && bounds.bottom > 0) {
        const ratio = (viewport - bounds.top) / (viewport + bounds.height);
        const shift = (ratio - .5) * Math.min(290, viewport * .33);
        interlude.style.setProperty("--interlude-shift", shift + "px");
      }
    }
  };

  const requestScrollUpdate = () => {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(updateScroll);
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  requestScrollUpdate();
}

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const entries = document.querySelectorAll("#home main .section-head");
  const reveal = new IntersectionObserver(records => {
    for (const record of records) {
      if (!record.isIntersecting) continue;
      record.target.classList.add("in-view");
      reveal.unobserve(record.target);
    }
  }, { threshold: .2 });
  entries.forEach(entry => reveal.observe(entry));
}

const workFilters = document.querySelector("[data-work-filters]");
if (workFilters) {
  const buttons = [...workFilters.querySelectorAll("[data-filter]")];
  const projects = [...document.querySelectorAll("[data-work-category]")];
  const indicator = document.createElement("span");
  indicator.className = "filter-indicator";
  indicator.setAttribute("aria-hidden", "true");
  let activeButton = buttons.find(button => button.getAttribute("aria-pressed") === "true");

  const positionIndicator = () => {
    if (!activeButton) return;
    Object.assign(indicator.style, {
      left: `${activeButton.offsetLeft}px`,
      top: `${activeButton.offsetTop}px`,
      width: `${activeButton.offsetWidth}px`,
      height: `${activeButton.offsetHeight}px`,
    });
  };

  workFilters.prepend(indicator);
  positionIndicator();
  workFilters.classList.add("has-indicator");
  if ("ResizeObserver" in window) {
    const filterResize = new ResizeObserver(positionIndicator);
    buttons.forEach(button => filterResize.observe(button));
    filterResize.observe(workFilters);
  }

  workFilters.addEventListener("click", event => {
    const clicked = event.target.closest("[data-filter]");
    if (!clicked) return;
    const filter = clicked.dataset.filter;
    activeButton = clicked;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button === clicked)));
    projects.forEach(project => {
      project.hidden = filter !== "all" && !project.dataset.workCategory.split(/\s+/).includes(filter);
    });
    positionIndicator();
  });
}

const preview = document.querySelector(".preview-dialog");
if (preview && typeof preview.showModal === "function") {
  const title = preview.querySelector("h2");
  const image = preview.querySelector("img");
  let openingLink;

  document.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[data-preview]");
    if (!link || preview.open) return;
    event.preventDefault();
    openingLink = link;
    title.textContent = link.dataset.preview;
    image.alt = link.querySelector("img").alt || link.dataset.preview;
    image.src = link.href;
    preview.showModal();
  });

  preview.addEventListener("click", event => {
    if (event.target === preview) preview.close();
  });
  preview.addEventListener("close", () => {
    image.removeAttribute("src");
    openingLink?.focus({ preventScroll: true });
  });
}
