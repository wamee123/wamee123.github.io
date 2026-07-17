"use strict";

/* -----------------------------
   BASIC PAGE INTERACTIONS
------------------------------ */

const menuButton = document.getElementById("menuButton");
const mainNav = document.getElementById("mainNav");
const navLinks = [...document.querySelectorAll(".main-nav a")];
const sections = [...document.querySelectorAll("main section[id]")];

menuButton.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

window.addEventListener("scroll", () => {
  let currentSection = "home";

  sections.forEach((section) => {
    const sectionTop = section.offsetTop - 160;

    if (window.scrollY >= sectionTop) {
      currentSection = section.id;
    }
  });

  navLinks.forEach((link) => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === `#${currentSection}`
    );
  });
});

const revealObserver = new IntersectionObserver(
  (entriesToReveal) => {
    entriesToReveal.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((element) => {
  revealObserver.observe(element);
});

/* -----------------------------
   ROTATING HERO ROLE
------------------------------ */

const roleElement = document.getElementById("changingRole");

const roles = [
  "Software Engineering Student",
  "Full-Stack Developer",
  "Android Developer",
  "Creative Builder"
];

let roleIndex = 0;

function changeRole() {
  roleElement.animate(
    [
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(-8px)" }
    ],
    {
      duration: 260,
      fill: "forwards"
    }
  ).onfinish = () => {
    roleIndex = (roleIndex + 1) % roles.length;
    roleElement.textContent = roles[roleIndex];

    roleElement.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "translateY(0)" }
      ],
      {
        duration: 300,
        fill: "forwards"
      }
    );
  };
}

window.setInterval(changeRole, 2500);

document.getElementById("currentYear").textContent =
  new Date().getFullYear();

/* -----------------------------
   CONTACT FORM
------------------------------ */

const PORTFOLIO_EMAIL = "wwameesha@gmail.com";

document
  .getElementById("contactForm")
  .addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document
      .getElementById("contactName")
      .value
      .trim();

    const email = document
      .getElementById("contactEmail")
      .value
      .trim();

    const subject = document
      .getElementById("contactSubject")
      .value
      .trim();

    const message = document
      .getElementById("contactMessage")
      .value
      .trim();

    const gmailLink =
      "https://mail.google.com/mail/?view=cm&fs=1" +
      "&to=" + encodeURIComponent(PORTFOLIO_EMAIL) +
      "&su=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
      );

    window.open(gmailLink, "_blank");
  });

  
/* -----------------------------
   ACHIEVEMENT DATA
------------------------------ */

const CATEGORIES = [
  { id: "all", label: "All", color: "#00e5ff" },
  { id: "project", label: "Projects", color: "#00e5ff" },
  { id: "certificate", label: "Certificates", color: "#9d7cff" },
  { id: "academic", label: "Academic", color: "#63ffb2" },
  { id: "creative", label: "Creative", color: "#ffb84d" }
];

const STORAGE_KEY = "wameesha_creative_portfolio_achievements_v2";

const LEGACY_STORAGE_KEYS = [
  "wameesha_creative_portfolio_achievements_v1",
  "wameesha_portfolio_entries_v2",
  "achv_portfolio_entries_v1"
];

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const STARTER_ACHIEVEMENTS = [
  {
    id: "starter_english_diploma",
    category: "certificate",
    title: "English Diploma",
    date: "",
    description:
      "Successfully completed an English Diploma at ESOFT Metro Campus.",
    link: "",
    photo:
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: "starter_foundation_it",
    category: "academic",
    title: "Foundation Course in IT",
    date: "",
    description:
      "Completed the Foundation Course in the IT pathway while progressing toward a software engineering degree.",
    link: "",
    photo:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: "starter_virtual_pal",
    category: "project",
    title: "Virtual Pal App",
    date: "",
    description:
      "Co-developed an Android virtual companion application using Java, Android Studio and Google Maps API.",
    link: "https://github.com/wamee123/Virtual-Pal-App",
    photo:
      "https://opengraph.githubassets.com/1/wamee123/Virtual-Pal-App"
  }
];

let achievements = [];
let activeFilter = "all";
let editingAchievementId = null;
let pendingPhoto = null;
let toastTimer = null;

/* -----------------------------
   ACHIEVEMENT ELEMENTS
------------------------------ */

const achievementElements = {
  addBtn: document.getElementById("addBtn"),
  filterList: document.getElementById("filterList"),
  exportBtn: document.getElementById("exportBtn"),
  importBtn: document.getElementById("importBtn"),
  importInput: document.getElementById("importInput"),
  emptyState: document.getElementById("emptyState"),
  grid: document.getElementById("achievementGrid"),

  modalOverlay: document.getElementById("modalOverlay"),
  modalClose: document.getElementById("modalClose"),
  modalTitle: document.getElementById("modalTitle"),
  cancelBtn: document.getElementById("cancelBtn"),

  form: document.getElementById("achievementForm"),
  categoryPicker: document.getElementById("categoryPicker"),
  title: document.getElementById("achievementTitle"),
  date: document.getElementById("achievementDate"),
  description: document.getElementById("achievementDescription"),
  link: document.getElementById("achievementLink"),
  photo: document.getElementById("achievementPhoto"),
  photoPreview: document.getElementById("photoPreview"),

  toast: document.getElementById("toast")
};

/* -----------------------------
   HELPERS
------------------------------ */

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (character) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return map[character];
  });
}

function isSafeUrl(value) {
  if (!value) {
    return true;
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function formatDate(value) {
  if (!value) {
    return "No date";
  }

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "No date";
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function getCategory(categoryId) {
  return (
    CATEGORIES.find((category) => category.id === categoryId) ||
    CATEGORIES[1]
  );
}

function showToast(message) {
  achievementElements.toast.textContent = message;
  achievementElements.toast.classList.add("show");

  window.clearTimeout(toastTimer);

  toastTimer = window.setTimeout(() => {
    achievementElements.toast.classList.remove("show");
  }, 2600);
}

/* -----------------------------
   STORAGE
------------------------------ */

function loadAchievements() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (savedData) {
      const parsedData = JSON.parse(savedData);
      achievements = Array.isArray(parsedData) ? parsedData : [];
      return;
    }

    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacyData = localStorage.getItem(legacyKey);

      if (legacyData) {
        const parsedLegacyData = JSON.parse(legacyData);

        if (Array.isArray(parsedLegacyData)) {
          achievements = parsedLegacyData.map((entry) => ({
            id:
              entry.id ||
              `achievement_${Date.now()}_${Math.random()
                .toString(36)
                .slice(2, 7)}`,
            category:
              entry.category === "professional"
                ? "project"
                : entry.category === "general"
                  ? "certificate"
                  : entry.category || "project",
            title: entry.title || "Untitled achievement",
            date: entry.date || "",
            description: entry.description || entry.desc || "",
            link: entry.link || "",
            photo: entry.photo || null
          }));

          saveAchievements();
          return;
        }
      }
    }

    achievements = [...STARTER_ACHIEVEMENTS];
    saveAchievements();
  } catch (error) {
    console.error("Could not load achievements:", error);
    achievements = [...STARTER_ACHIEVEMENTS];
  }
}

function saveAchievements() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(achievements));
    return true;
  } catch (error) {
    console.error("Could not save achievements:", error);

    showToast(
      "Browser storage is full. Remove a large image or export a backup."
    );

    return false;
  }
}

/* -----------------------------
   FILTERS AND CARDS
------------------------------ */

function renderFilters() {
  achievementElements.filterList.innerHTML = CATEGORIES.map((category) => {
    const count =
      category.id === "all"
        ? achievements.length
        : achievements.filter(
            (achievement) => achievement.category === category.id
          ).length;

    return `
      <button
        type="button"
        class="filter-button ${activeFilter === category.id ? "active" : ""}"
        data-filter="${category.id}"
      >
        ${escapeHtml(category.label)} (${count})
      </button>
    `;
  }).join("");

  achievementElements.filterList
    .querySelectorAll("[data-filter]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;
        renderAchievements();
      });
    });
}

function renderAchievements() {
  renderFilters();

  const visibleAchievements = achievements
    .filter((achievement) => {
      return (
        activeFilter === "all" ||
        achievement.category === activeFilter
      );
    })
    .sort((first, second) => {
      return String(second.date || "").localeCompare(
        String(first.date || "")
      );
    });

  achievementElements.emptyState.hidden =
    visibleAchievements.length !== 0;

  achievementElements.grid.innerHTML = visibleAchievements
    .map((achievement) => {
      const category = getCategory(achievement.category);
      const safeLink = isSafeUrl(achievement.link)
        ? achievement.link
        : "";

      return `
        <article
          class="achievement-card"
          style="--achievement-color:${category.color}"
        >
          ${
            achievement.photo
              ? `
                <img
                  class="achievement-card-image"
                  src="${escapeHtml(achievement.photo)}"
                  alt="${escapeHtml(achievement.title)}"
                >
              `
              : ""
          }

          <div class="achievement-card-body">
            <div class="achievement-meta">
              <span class="achievement-category">
                ${escapeHtml(category.label)}
              </span>

              <span>${escapeHtml(formatDate(achievement.date))}</span>
            </div>

            <h3>${escapeHtml(achievement.title)}</h3>

            ${
              achievement.description
                ? `<p>${escapeHtml(achievement.description)}</p>`
                : ""
            }

            ${
              safeLink
                ? `
                  <a
                    class="achievement-link"
                    href="${escapeHtml(safeLink)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View link ↗
                  </a>
                `
                : ""
            }

            <div class="achievement-actions">
              <button
                type="button"
                data-edit="${escapeHtml(achievement.id)}"
              >
                Edit
              </button>

              <button
                type="button"
                class="delete-achievement"
                data-delete="${escapeHtml(achievement.id)}"
              >
                Delete
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  achievementElements.grid
    .querySelectorAll("[data-edit]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        openAchievementModal(button.dataset.edit);
      });
    });

  achievementElements.grid
    .querySelectorAll("[data-delete]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        deleteAchievement(button.dataset.delete);
      });
    });
}

/* -----------------------------
   ACHIEVEMENT MODAL
------------------------------ */

function renderCategoryPicker(selectedCategory) {
  achievementElements.categoryPicker.innerHTML = CATEGORIES
    .filter((category) => category.id !== "all")
    .map((category) => {
      return `
        <button
          type="button"
          class="category-chip ${
            category.id === selectedCategory ? "selected" : ""
          }"
          style="--chip-color:${category.color}"
          data-category="${category.id}"
        >
          ${escapeHtml(category.label)}
        </button>
      `;
    })
    .join("");

  achievementElements.categoryPicker
    .querySelectorAll("[data-category]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        achievementElements.categoryPicker
          .querySelectorAll(".category-chip")
          .forEach((chip) => {
            chip.classList.remove("selected");
          });

        button.classList.add("selected");
      });
    });
}

function openAchievementModal(achievementId = null) {
  editingAchievementId = achievementId;
  pendingPhoto = null;

  achievementElements.form.reset();
  achievementElements.photoPreview.hidden = true;
  achievementElements.photoPreview.removeAttribute("src");

  const achievement = achievementId
    ? achievements.find((item) => item.id === achievementId)
    : null;

  achievementElements.modalTitle.textContent = achievement
    ? "Edit achievement"
    : "Add achievement";

  renderCategoryPicker(
    achievement ? achievement.category : "project"
  );

  if (achievement) {
    achievementElements.title.value = achievement.title || "";
    achievementElements.date.value = achievement.date || "";
    achievementElements.description.value =
      achievement.description || "";
    achievementElements.link.value = achievement.link || "";

    if (achievement.photo) {
      pendingPhoto = achievement.photo;
      achievementElements.photoPreview.src = achievement.photo;
      achievementElements.photoPreview.hidden = false;
    }
  }

  achievementElements.modalOverlay.classList.add("open");
  document.body.style.overflow = "hidden";

  window.setTimeout(() => {
    achievementElements.title.focus();
  }, 50);
}

function closeAchievementModal() {
  achievementElements.modalOverlay.classList.remove("open");
  document.body.style.overflow = "";

  editingAchievementId = null;
  pendingPhoto = null;
  achievementElements.form.reset();
}

function deleteAchievement(achievementId) {
  const achievement = achievements.find(
    (item) => item.id === achievementId
  );

  if (!achievement) {
    return;
  }

  const confirmed = window.confirm(
    `Delete "${achievement.title}"? This cannot be undone.`
  );

  if (!confirmed) {
    return;
  }

  achievements = achievements.filter(
    (item) => item.id !== achievementId
  );

  saveAchievements();
  renderAchievements();
  showToast("Achievement deleted.");
}

/* -----------------------------
   IMAGE UPLOAD
------------------------------ */

achievementElements.photo.addEventListener("change", (event) => {
  const file = event.target.files[0];

  if (!file) {
    return;
  }

  if (!file.type.startsWith("image/")) {
    showToast("Please choose a valid image file.");
    event.target.value = "";
    return;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    showToast("Please choose an image smaller than 2 MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.addEventListener("load", () => {
    pendingPhoto = reader.result;
    achievementElements.photoPreview.src = pendingPhoto;
    achievementElements.photoPreview.hidden = false;
  });

  reader.addEventListener("error", () => {
    showToast("The image could not be read.");
  });

  reader.readAsDataURL(file);
});

/* -----------------------------
   SAVE ACHIEVEMENT
------------------------------ */

achievementElements.form.addEventListener("submit", (event) => {
  event.preventDefault();

  const selectedCategory =
    achievementElements.categoryPicker.querySelector(
      ".category-chip.selected"
    );

  const title = achievementElements.title.value.trim();
  const date = achievementElements.date.value;
  const description =
    achievementElements.description.value.trim();
  const link = achievementElements.link.value.trim();
  const category = selectedCategory
    ? selectedCategory.dataset.category
    : "project";

  if (!title) {
    achievementElements.title.focus();
    showToast("Please enter an achievement title.");
    return;
  }

  if (link && !isSafeUrl(link)) {
    achievementElements.link.focus();
    showToast("Please enter a valid http or https link.");
    return;
  }

  if (editingAchievementId) {
    const achievement = achievements.find(
      (item) => item.id === editingAchievementId
    );

    if (!achievement) {
      showToast("That achievement could not be found.");
      closeAchievementModal();
      return;
    }

    Object.assign(achievement, {
      category,
      title,
      date,
      description,
      link,
      photo: pendingPhoto || null
    });

    if (!saveAchievements()) {
      return;
    }

    showToast("Achievement updated.");
  } else {
    const newAchievement = {
      id:
        `achievement_${Date.now()}_` +
        Math.random().toString(36).slice(2, 7),
      category,
      title,
      date,
      description,
      link,
      photo: pendingPhoto || null
    };

    achievements.push(newAchievement);

    if (!saveAchievements()) {
      achievements.pop();
      return;
    }

    showToast("Achievement added.");
  }

  closeAchievementModal();
  renderAchievements();
});

/* -----------------------------
   EXPORT AND IMPORT
------------------------------ */

achievementElements.exportBtn.addEventListener("click", () => {
  const backup = {
    entries: achievements,
    exportedAt: new Date().toISOString()
  };

  const file = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const fileUrl = URL.createObjectURL(file);
  const downloadLink = document.createElement("a");

  downloadLink.href = fileUrl;
  downloadLink.download =
    "wameesha-portfolio-achievements.json";

  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();

  URL.revokeObjectURL(fileUrl);
  showToast("Backup exported.");
});

achievementElements.importBtn.addEventListener("click", () => {
  achievementElements.importInput.click();
});

achievementElements.importInput.addEventListener(
  "change",
  (event) => {
    const file = event.target.files[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.addEventListener("load", () => {
      try {
        const backup = JSON.parse(reader.result);

        if (!backup || !Array.isArray(backup.entries)) {
          throw new Error("Invalid backup");
        }

        const shouldMerge = window.confirm(
          "Press OK to merge with your existing achievements. Press Cancel to replace them."
        );

        achievements = shouldMerge
          ? [...achievements, ...backup.entries]
          : backup.entries;

        saveAchievements();
        activeFilter = "all";
        renderAchievements();
        showToast("Backup imported.");
      } catch (error) {
        console.error("Could not import backup:", error);
        showToast("This is not a valid achievement backup.");
      } finally {
        event.target.value = "";
      }
    });

    reader.readAsText(file);
  }
);

/* -----------------------------
   MODAL EVENTS
------------------------------ */

achievementElements.addBtn.addEventListener("click", () => {
  openAchievementModal();
});

achievementElements.modalClose.addEventListener(
  "click",
  closeAchievementModal
);

achievementElements.cancelBtn.addEventListener(
  "click",
  closeAchievementModal
);

achievementElements.modalOverlay.addEventListener(
  "click",
  (event) => {
    if (event.target === achievementElements.modalOverlay) {
      closeAchievementModal();
    }
  }
);

document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    achievementElements.modalOverlay.classList.contains("open")
  ) {
    closeAchievementModal();
  }
});

/* -----------------------------
   START
------------------------------ */

loadAchievements();
renderAchievements();


