(function () {
  "use strict";
  document.querySelectorAll("[data-language-switcher] a").forEach(function (link) {
    link.addEventListener("click", function () {
      link.setAttribute("aria-label", link.getAttribute("aria-label") || link.textContent.trim());
    });
  });
}());
