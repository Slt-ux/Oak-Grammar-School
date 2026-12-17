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

document.getElementById("admission-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const formStatus = form.querySelector(".form-status");
  const formData = new FormData(form);
  const submission = {
    name: formData.get("name").trim(),
    email: formData.get("email").trim(),
    year: formData.get("year"),
    submittedAt: new Date().toISOString()
  };
  const payload = Object.fromEntries(formData.entries());

  submitButton.disabled = true;
  submitButton.textContent = "Sending request...";
  formStatus.textContent = "Sending your request directly to the school. Please wait.";
  const submissionModal = document.getElementById("submission-modal");
  const status = document.getElementById("submission-message");
  document.getElementById("submission-name").textContent = submission.name;
  document.getElementById("submission-email").textContent = submission.email;
  document.getElementById("submission-year").textContent = submission.year;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("https://formsubmit.co/ajax/nkunim94@gmail.com", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!response.ok) throw new Error("The email service is temporarily unavailable.");
    const result = await response.json();
    if (result.success !== true && result.success !== "true") {
      throw new Error("The email service did not accept your request.");
    }

    try {
      const submissions = JSON.parse(localStorage.getItem("oakAdmissionSubmissions") || "[]");
      submissions.push(submission);
      localStorage.setItem("oakAdmissionSubmissions", JSON.stringify(submissions));
    } catch (error) {
      console.warn("The request was accepted, but its local backup could not be saved.", error);
    }

    form.reset();
    formStatus.textContent = "";
    document.getElementById("submission-title").textContent = "Request sent";
    status.textContent = "The email service accepted your admission request.";
    submissionModal.querySelector(".mailto-fallback").hidden = true;
    admissionModal.close();
    submissionModal.showModal();
  } catch (error) {
    const emailBody = [
      "Oak Grammar School admission request",
      "",
      `Parent or guardian: ${submission.name}`,
      `Email: ${submission.email}`,
      `Child's year group: ${submission.year}`,
      `Submitted: ${submission.submittedAt}`
    ].join("\n");
    const mailto = `mailto:nkunim94@gmail.com?subject=${encodeURIComponent("Oak Grammar School admission request")}&body=${encodeURIComponent(emailBody)}`;
    const fallback = submissionModal.querySelector(".mailto-fallback");
    fallback.href = mailto;
    fallback.hidden = false;
    document.getElementById("submission-title").textContent = "Request needs email confirmation";
    status.textContent = controller.signal.aborted
      ? "The email service timed out. Open the email app and send the prepared request; email delivery cannot be confirmed automatically."
      : `${error.message} Open the email app and send the prepared request; email delivery cannot be confirmed automatically.`;
    admissionModal.close();
    submissionModal.showModal();
    window.setTimeout(() => {
      window.location.href = mailto;
    }, 250);
  } finally {
    clearTimeout(timeoutId);
    submitButton.disabled = false;
    submitButton.innerHTML = 'Request an application <span>→</span>';
  }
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
