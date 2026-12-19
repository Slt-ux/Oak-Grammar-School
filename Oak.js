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

const pictureInput = document.getElementById("picture-input");
document.querySelector("[data-choose-pictures]").addEventListener("click", () => pictureInput.click());

pictureInput.addEventListener("change", () => {
  const pictureGrid = document.querySelector(".picture-grid");
  const files = [...pictureInput.files].filter(file => file.type.startsWith("image/"));
  if (!files.length) return;

  const firstAvailableSlot = pictureGrid.querySelectorAll(".picture-slot img").length;
  files.forEach((file, index) => {
    let slot = pictureGrid.querySelectorAll(".picture-slot")[firstAvailableSlot + index];
    if (!slot) {
      slot = document.createElement("figure");
      slot.className = "picture-slot";
      pictureGrid.appendChild(slot);
    }

    const existingImage = slot.querySelector("img");
    if (existingImage?.dataset.objectUrl) URL.revokeObjectURL(existingImage.dataset.objectUrl);

    const image = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    image.dataset.objectUrl = objectUrl;
    image.src = objectUrl;
    image.alt = file.name ? `School picture: ${file.name}` : `Oak Grammar School picture ${index + 1}`;
    slot.replaceChildren(image);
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
  const formData = new FormData(form);
  const submission = {
    name: formData.get("name").trim(),
    email: formData.get("email").trim(),
    year: formData.get("year"),
    submittedAt: new Date().toISOString()
  };

  let submissions;
  try {
    submissions = JSON.parse(localStorage.getItem("oakAdmissionSubmissions") || "[]");
    submissions.push(submission);
    localStorage.setItem("oakAdmissionSubmissions", JSON.stringify(submissions));
  } catch {
    const status = document.getElementById("submission-message");
    status.textContent = "This browser could not save your request. Please try again or email the school directly.";
    admissionModal.close();
    document.getElementById("submission-modal").showModal();
    return;
  }

  formData.append("_subject", "New Oak Grammar School admission request");
  formData.append("_template", "table");
  formData.append("_captcha", "false");

  const submissionModal = document.getElementById("submission-modal");
  const status = document.getElementById("submission-message");
  const mailLink = submissionModal.querySelector(".mailto-fallback");
  document.getElementById("submission-name").textContent = submission.name;
  document.getElementById("submission-email").textContent = submission.email;
  document.getElementById("submission-year").textContent = submission.year;
  const emailBody = [
    "Oak Grammar School admission request",
    "",
    `Parent or guardian: ${submission.name}`,
    `Email: ${submission.email}`,
    `Child's year group: ${submission.year}`,
    `Submitted: ${submission.submittedAt}`
  ].join("\n");
  mailLink.href = `mailto:nkunim94@gmail.com?subject=${encodeURIComponent("Oak Grammar School admission request")}&body=${encodeURIComponent(emailBody)}`;

  form.reset();
  admissionModal.close();
  submissionModal.showModal();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  fetch("https://formsubmit.co/ajax/nkunim94@gmail.com", {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: formData,
    signal: controller.signal
  }).then(async response => {
    if (!response.ok) throw new Error("Email service unavailable");
    const result = await response.json();
    if (result.success !== true && result.success !== "true") {
      throw new Error(result.message || "Email service did not accept the request");
    }
    document.getElementById("submission-title").textContent = "Request sent";
    status.textContent = "The email service accepted your request.";
    mailLink.hidden = true;
  }).catch(() => {
    document.getElementById("submission-title").textContent = "Request saved";
    status.textContent = "Email delivery could not be confirmed. Your request is saved only in this browser and has not reached the school.";
    mailLink.hidden = false;
  }).finally(() => {
    clearTimeout(timeoutId);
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
