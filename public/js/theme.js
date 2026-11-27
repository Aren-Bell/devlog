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

  button.addEventListener("click", () => {
    preference = document.body.classList.contains("dark") ? "light" : "dark";
    localStorage.setItem("devlog-theme", preference);
    applyTheme();
  });
  systemTheme.addEventListener("change", applyTheme);
  applyTheme();
})();
