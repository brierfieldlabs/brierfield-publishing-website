const toggle = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-nav]");

if (toggle && nav) {
  document.documentElement.classList.add("js");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    nav.dataset.open = String(open);
  });

  nav.addEventListener("click", event => {
    if (event.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      nav.dataset.open = "false";
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true" && toggle.getClientRects().length) {
      toggle.setAttribute("aria-expanded", "false");
      nav.dataset.open = "false";
      toggle.focus();
    }
  });
}

const copyButton = document.querySelector("[data-copy-email]");
const copyStatus = document.querySelector("[data-copy-status]");

if (copyButton && copyStatus) {
  copyButton.hidden = false;
  copyButton.addEventListener("click", async () => {
    const address = copyButton.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(address);
      copyStatus.textContent = "Email address copied.";
    } catch {
      copyStatus.textContent = "Could not copy automatically. You can select this address: " + address;
    }
  });
}
// Re-align a newly opened book link after the browser finishes navigation.
// Preserve normal scroll restoration when returning to a cached page.
function alignBookLink() {
  const book = document.querySelector(".book-card:target");
  if (book) requestAnimationFrame(() => book.scrollIntoView({ block: "start" }));
}

window.addEventListener("pageshow", event => {
  if (!event.persisted) alignBookLink();
});
window.addEventListener("hashchange", alignBookLink);
