const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".topnav");

menuToggle.addEventListener("click", () => {
  const open = menuToggle.classList.toggle("open");
  nav.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".topnav a").forEach(link => {
  link.addEventListener("click", () => {
    menuToggle.classList.remove("open");
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const sections = [...document.querySelectorAll("main section[id], footer[id]")];
const navLinks = [...document.querySelectorAll(".topnav a[href^='#']")];

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
    });
  });
}, { rootMargin: "-35% 0px -55%", threshold: 0 });

sections.forEach(section => observer.observe(section));

const admissionModal = document.getElementById("admission-modal");
const welcomeModal = document.getElementById("welcome-modal");

document.querySelectorAll("[data-open-admissions]").forEach(button => {
  button.addEventListener("click", () => admissionModal.showModal());
});

document.querySelectorAll("[data-open-welcome]").forEach(button => {
  button.addEventListener("click", () => welcomeModal.showModal());
});

document.querySelectorAll("[data-close-modal]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.close();
  });
});

document.getElementById("admission-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  form.hidden = true;
  form.nextElementSibling.hidden = false;
});
