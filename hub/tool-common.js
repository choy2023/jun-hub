// Shared bootstrap for every tool page: theme toggle + language switcher + i18n init.
// Load as a module after the page's own script:  <script type="module" src="/hub/tool-common.js"></script>
import { init as i18nInit, switcher } from "/hub/i18n.js";

(function () {
  const KEY = "jun-theme";
  const btn = document.getElementById("btn-theme");
  if (btn) {
    btn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = cur;
      try { localStorage.setItem(KEY, cur); } catch (_) {}
    });
  }
  // mount the language switcher into every element with data-lang-switch (usually next to the theme button)
  document.querySelectorAll("[data-lang-switch]").forEach((host) => host.replaceChildren(switcher()));
  i18nInit();
})();
