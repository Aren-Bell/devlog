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
        await document.startViewTransition(applyTheme).finished;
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
