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
  const submitButton = form.querySelector('button[type="submit"]');
  const formData = new FormData(form);
  const submission = {
    name: formData.get("name").trim(),
    email: formData.get("email").trim(),
    year: formData.get("year"),
    submittedAt: new Date().toISOString()
  };

  const submissions = JSON.parse(localStorage.getItem("oakAdmissionSubmissions") || "[]");
  submissions.push(submission);
  localStorage.setItem("oakAdmissionSubmissions", JSON.stringify(submissions));

  formData.append("_subject", "New Oak Grammar School admission request");
  formData.append("_template", "table");
  formData.append("_captcha", "false");

  submitButton.disabled = true;
  submitButton.textContent = "Sending...";

  fetch("https://formsubmit.co/ajax/nkunim94@gmail.com", {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData
  }).then(async response => {
    if (!response.ok) throw new Error("Email service unavailable");
    const result = await response.json();
    if (result.success !== true && result.success !== "true") {
      throw new Error(result.message || "Email service did not accept the request");
    }
    form.hidden = true;
    form.nextElementSibling.hidden = false;
  }).catch(() => {
    submitButton.disabled = false;
    submitButton.textContent = "Request an application →";
    const status = form.nextElementSibling;
    const mailLink = status.querySelector(".mailto-fallback");
    status.querySelector("p").textContent =
      "Your request has not been emailed. It was saved only in this browser.";
    const emailBody = [
      "Oak Grammar School admission request",
      "",
      `Parent or guardian: ${submission.name}`,
      `Email: ${submission.email}`,
      `Child's year group: ${submission.year}`,
      `Submitted: ${submission.submittedAt}`
    ].join("\n");
    mailLink.href = `mailto:nkunim94@gmail.com?subject=${encodeURIComponent("Oak Grammar School admission request")}&body=${encodeURIComponent(emailBody)}`;
    mailLink.hidden = false;
    status.querySelector(".email-help").hidden = false;
    status.hidden = false;
  });
});

document.querySelector(".success-export").addEventListener("click", () => {
  const submissions = JSON.parse(localStorage.getItem("oakAdmissionSubmissions") || "[]");
  if (!submissions.length) return;

  const escapeCsv = value => `"${String(value).replaceAll('"', '""')}"`;
  const rows = [
    ["Submitted At", "Parent or Guardian", "Email", "Year Group"],
    ...submissions.map(item => [item.submittedAt, item.name, item.email, item.year])
  ];
  const csv = rows.map(row => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "oak-admission-submissions.csv";
  link.click();
  URL.revokeObjectURL(url);
});
