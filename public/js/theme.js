(() => {
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const button = document.querySelector("#theme");
  let preference = localStorage.getItem("devlog-theme");

  function applyTheme() {
    const dark = preference ? preference === "dark" : systemTheme.matches;
    document.body.classList.toggle("dark", dark);
    button.setAttribute("aria-pressed", String(dark));
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.body).getPropertyValue("--bg").trim();
  }

  let changingTheme = false;
  async function transitionTheme() {
    if (changingTheme) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applyTheme();
      return;
    }
    changingTheme = true;
    try {
      if (document.startViewTransition) {
        const rect = button.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(
          Math.max(x, innerWidth - x),
          Math.max(y, innerHeight - y),
        );
        const transition = document.startViewTransition(applyTheme);
        await transition.ready;
        await document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + radius + "px at " + x + "px " + y + "px)",
            ],
          },
          {
            duration: 1000,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ).finished;
        await transition.finished;
      } else {
        const fadeOut = document.body.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 350, fill: "forwards" },
        );
        await fadeOut.finished;
        applyTheme();
        const fadeIn = document.body.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 550, fill: "forwards" },
        );
        await fadeIn.finished;
        fadeOut.cancel();
        fadeIn.cancel();
      }
    } finally {
      changingTheme = false;
    }
  }

  button.addEventListener("click", () => {
    if (changingTheme) return;
    preference = document.body.classList.contains("dark") ? "light" : "dark";
    localStorage.setItem("devlog-theme", preference);
    transitionTheme();
  });
  systemTheme.addEventListener("change", transitionTheme);
  applyTheme();
})();
