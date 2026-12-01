(() => {
  const standalone = document.body.hasAttribute("data-stack-page");
  const triggers = [...document.querySelectorAll("[data-stack-open]")];
  if ((!standalone && triggers.length === 0) || !window.HTMLDialogElement?.prototype.showModal) return;

  const collections = [
    {
      title: "In my workflow",
      tools: [
        ["Figma", "https://www.figma.com/", "figma.svg"],
        ["FigJam", "https://www.figma.com/figjam/", "figjam.svg"],
        ["Sketch", "https://www.sketch.com/", "sketch.svg"],
        ["Illustrator", "https://www.adobe.com/products/illustrator.html", "illustrator.svg"],
        ["Cursor", "https://cursor.com/", "cursor.svg"],
        ["Codex", "https://openai.com/codex/", "codex.svg"],
        ["Claude", "https://claude.ai/", "claude.svg"],
      ],
    },
    {
      title: "Also in the collection",
      tools: [
        ["ProtoPie", "https://www.protopie.io/", "protopie.png"],
        ["Rive", "https://rive.app/", "rive.svg"],
        ["Spline", "https://spline.design/", "spline.png"],
        ["Framer", "https://www.framer.com/", "framer.svg"],
        ["Shopify", "https://www.shopify.com/", "shopify.svg"],
        ["WordPress", "https://wordpress.org/", "wordpress.svg"],
        ["v0", "https://v0.app/", "v0.svg"],
        ["Lovable", "https://lovable.dev/", "lovable.svg"],
        ["Supernova", "https://www.supernova.io/", "supernova.png"],
        ["Maze", "https://maze.co/", "maze.svg"],
        ["Voiceflow", "https://www.voiceflow.com/", "voiceflow.png"],
        ["Botpress", "https://botpress.com/", "botpress.png"],
        ["Jitter", "https://jitter.video/", "jitter.png"],
        ["Rotato", "https://rotato.app/", "rotato.png"],
        ["Midjourney", "https://www.midjourney.com/", "midjourney.svg"],
        ["ChatGPT", "https://chatgpt.com/", "chatgpt.svg"],
        ["Premiere", "https://www.adobe.com/products/premiere.html", "premiere.svg"],
        ["After Effects", "https://www.adobe.com/products/aftereffects.html", "after-effects.svg"],
        ["HighLevel", "https://www.gohighlevel.com/", "highlevel.png"],
        ["Linear", "https://linear.app/", "linear.svg"],
      ],
    },
  ];

  const drawer = document.createElement("dialog");
  drawer.className = "stack-drawer";
  drawer.id = "stack-drawer";
  drawer.setAttribute("aria-labelledby", "stack-title");
  drawer.setAttribute("data-lenis-prevent", "");
  drawer.innerHTML =
    '<header class="stack-drawer-head">' +
      '<h2 id="stack-title">Stack</h2>' +
      '<button type="button" class="stack-close" aria-label="Close Stack" autofocus><span aria-hidden="true">×</span></button>' +
    "</header>";

  for (const { title, tools } of collections) {
    const group = document.createElement("section");
    group.className = "stack-group";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const list = document.createElement("ul");
    list.className = "stack-tools";

    for (const [name, href, logo] of tools) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "stack-tool";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const tile = document.createElement("span");
      tile.className = "stack-tool-icon";
      tile.setAttribute("aria-hidden", "true");
      const image = document.createElement("img");
      image.alt = "";
      image.src = "assets/stack/" + logo;
      image.width = 32;
      image.height = 32;
      image.loading = "lazy";
      const label = document.createElement("span");
      label.className = "stack-tool-name";
      label.textContent = name;

      tile.append(image);
      link.append(tile, label);
      item.append(link);
      list.append(item);
    }

    group.append(heading, list);
    drawer.append(group);
  }

  document.body.append(drawer);
  const close = drawer.querySelector(".stack-close");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let opener;
  let pointerOnBackdrop = false;

  const openDrawer = trigger => {
    if (drawer.open) return;
    opener = trigger;
    drawer.showModal();
    drawer.scrollTop = 0;
    document.documentElement.classList.add("stack-overlay-open");
    opener?.setAttribute("aria-expanded", "true");
    close.focus({ preventScroll: true });
  };

  const closeDrawer = () => {
    if (!drawer.open || drawer.classList.contains("is-closing")) return;
    if (reduced.matches) {
      drawer.close();
      return;
    }
    drawer.classList.add("is-closing");
    const finish = () => {
      clearTimeout(timer);
      drawer.removeEventListener("animationend", finish);
      drawer.close();
    };
    const timer = setTimeout(finish, 400);
    drawer.addEventListener("animationend", finish);
  };

  for (const trigger of triggers) {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", drawer.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openDrawer(trigger);
    });
  }

  close.addEventListener("click", closeDrawer);
  drawer.addEventListener("cancel", event => {
    event.preventDefault();
    closeDrawer();
  });
  const onBackdrop = event => {
    const rect = drawer.getBoundingClientRect();
    return event.target === drawer && (event.clientX < rect.left || event.clientX > rect.right);
  };
  drawer.addEventListener("pointerdown", event => {
    pointerOnBackdrop = onBackdrop(event);
  });
  drawer.addEventListener("click", event => {
    if (pointerOnBackdrop && onBackdrop(event)) closeDrawer();
  });
  drawer.addEventListener("close", () => {
    drawer.classList.remove("is-closing");
    document.documentElement.classList.remove("stack-overlay-open");
    opener?.setAttribute("aria-expanded", "false");
    if (standalone) {
      const fallback = new URL("index.html", location.href);
      const previous = new URL(document.referrer || fallback.href, location.href);
      location.replace(previous.origin === location.origin && previous.pathname !== location.pathname ? previous : fallback);
      return;
    }

    const target = opener?.getClientRects().length ? opener : opener?.closest(".masthead")?.querySelector(".menu-toggle");
    target?.focus({ preventScroll: true });
  });

  if (standalone) openDrawer();
})();
