const menuToggle = document.querySelector(".menu-toggle");
const navigationPanel = document.querySelector(".navigation-panel");
const siteHeader = document.querySelector(".site-header");
const scrollProgress = document.querySelector(".scroll-progress");

const updateScrollState = () => {
  const scrollableDistance =
    document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    scrollableDistance > 0 ? window.scrollY / scrollableDistance : 0;

  if (siteHeader) siteHeader.classList.toggle("is-scrolled", window.scrollY > 8);
  if (scrollProgress) {
    scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
  }
};

let scrollUpdateQueued = false;
window.addEventListener(
  "scroll",
  () => {
    if (scrollUpdateQueued) return;
    scrollUpdateQueued = true;
    window.requestAnimationFrame(() => {
      updateScrollState();
      scrollUpdateQueued = false;
    });
  },
  { passive: true },
);
updateScrollState();

if (menuToggle && navigationPanel) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navigationPanel.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute(
      "aria-label",
      isExpanded ? "Open navigation menu" : "Close navigation menu",
    );
    navigationPanel.classList.toggle("is-open", !isExpanded);
  });

  navigationPanel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (
      menuToggle.getAttribute("aria-expanded") === "true" &&
      event.target instanceof Node &&
      !navigationPanel.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !motionPreference.matches) {
  const revealSelectors = [
    ".about-visual",
    ".about-copy",
    ".section-heading",
    ".course-card",
    ".training-item",
    ".gallery-card",
    ".placement-copy",
    ".placement-row",
    ".leadership-card",
    ".leadership-support-card",
    ".why-card",
    ".process-list",
    ".process-step",
    ".stories-layout > *",
    ".faq-intro",
    ".faq-item",
    ".contact-copy",
    ".contact-form",
  ];
  const revealElements = document.querySelectorAll(revealSelectors.join(","));

  revealElements.forEach((element) => {
    const siblings = element.parentElement
      ? [...element.parentElement.children].filter((sibling) =>
          sibling.matches(revealSelectors.join(",")),
        )
      : [];
    element.classList.add("reveal");
    element.style.setProperty(
      "--reveal-index",
      String(Math.min(siblings.indexOf(element), 5)),
    );
  });

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -35px 0px" },
  );

  revealElements.forEach((element) => revealObserver.observe(element));
  document.body.classList.add("motion-ready");
}

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        document
          .querySelectorAll(`.navigation-links a[href="#${entry.target.id}"]`)
          .forEach((link) => link.setAttribute("aria-current", "location"));
        document
          .querySelectorAll(`.navigation-links a:not([href="#${entry.target.id}"])`)
          .forEach((link) => link.removeAttribute("aria-current"));
      });
    },
    { rootMargin: "-30% 0px -60% 0px" },
  );

  document
    .querySelectorAll("#home, #about, #courses, #training, #placement, #team, #contact")
    .forEach((section) => sectionObserver.observe(section));
}

const yearElement = document.querySelector("#current-year");
if (yearElement) yearElement.textContent = String(new Date().getFullYear());

const enquiryForm = document.querySelector("#enquiry-form");
const formStatus = document.querySelector("#form-status");

if (enquiryForm instanceof HTMLFormElement && formStatus) {
  const submitButton = enquiryForm.querySelector('button[type="submit"]');

  enquiryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus.classList.remove("is-error", "is-success");

    if (window.location.protocol === "file:") {
      formStatus.classList.add("is-error");
      formStatus.textContent =
        "This page is opened as a local file. Publish it or run it through a web server before sending an enquiry.";
      return;
    }

    if (!(submitButton instanceof HTMLButtonElement)) {
      throw new Error("The enquiry form submit button is missing.");
    }

    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Sending enquiry...";
    formStatus.textContent = "";

    try {
      const response = await fetch(enquiryForm.action, {
        method: "POST",
        body: new FormData(enquiryForm),
        headers: { Accept: "application/json" },
      });

      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error(
          "The email service returned an unreadable response. Please try again later.",
        );
      }

      if (
        !response.ok ||
        (result.success !== "true" && result.success !== true)
      ) {
        throw new Error(
          typeof result.message === "string"
            ? result.message
            : "Your enquiry could not be sent. Please try again later.",
        );
      }

      window.location.assign("thank-you.html");
    } catch (error) {
      formStatus.classList.add("is-error");
      formStatus.textContent =
        error instanceof Error
          ? error.message
          : "Your enquiry could not be sent. Please try again later.";
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
      submitButton.innerHTML = 'Send an enquiry <span aria-hidden="true">↗</span>';
    }
  });
}
