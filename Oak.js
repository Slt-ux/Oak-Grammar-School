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

  submitButton.disabled = true;
  submitButton.textContent = "Sending request...";
  formStatus.textContent = "Sending your request directly to the school. Please wait.";
  const submissionModal = document.getElementById("submission-modal");
  const status = document.getElementById("submission-message");
  document.getElementById("submission-name").textContent = submission.name;
  document.getElementById("submission-email").textContent = submission.email;
  document.getElementById("submission-year").textContent = submission.year;

  let sent = false;
  for (let attempt = 1; attempt <= 3 && !sent; attempt++) {
    formStatus.textContent = attempt === 1
      ? "Sending your request directly to the school. Please wait."
      : `Retrying FormSubmit (${attempt} of 3)...`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("https://formsubmit.co/ajax/nkunim94@gmail.com", {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: formData,
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || (result.success !== true && result.success !== "true")) {
        throw new Error(result.message || "FormSubmit did not accept the request.");
      }
      sent = true;
    } catch (error) {
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 1000));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  submitButton.disabled = false;
  submitButton.innerHTML = 'Request an application <span>→</span>';

  if (sent) {
    try {
      const submissions = JSON.parse(localStorage.getItem("oakAdmissionSubmissions") || "[]");
      submissions.push(submission);
      localStorage.setItem("oakAdmissionSubmissions", JSON.stringify(submissions));
    } catch (error) {
      console.warn("The request was sent, but its local backup could not be saved.", error);
    }
    form.reset();
    formStatus.textContent = "";
    document.getElementById("submission-title").textContent = "Request sent";
    status.textContent = "FormSubmit accepted your admission request.";
    admissionModal.close();
    submissionModal.showModal();
  } else {
    formStatus.textContent = "FormSubmit could not confirm delivery after 3 attempts. Please keep this page open and try again; if you use this form repeatedly, verify that FormSubmit has activated nkunim94@gmail.com.";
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
