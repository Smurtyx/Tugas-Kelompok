(function () {
  "use strict";

  const app = document.getElementById("app-content");
  const fragments = [
    "parts/landing.html",
    "parts/learning.html",
    "parts/math-game.html",
    "parts/tebak-game.html",
    "parts/shared-ui.html"
  ];

  function showLoadError(message) {
    const notice = document.createElement("p");
    notice.className = "load-error";
    notice.setAttribute("role", "alert");
    notice.textContent = `Edukids tidak dapat dimuat. ${message} Jalankan halaman melalui VS Code Live Server.`;
    app.replaceChildren(notice);
  }

  async function loadApp() {
    try {
      const contents = await Promise.all(
        fragments.map(async (path) => {
          const response = await fetch(path);
          if (!response.ok) {
            throw new Error(`Gagal memuat ${path} (${response.status}).`);
          }
          return response.text();
        })
      );

      app.innerHTML = contents.join("\n");
      const requiredIds = [
        "landing-view",
        "learning-view",
        "game-view",
        "tebak-view",
        "btn-open-profile",
        "btn-open-progress",
        "btn-open-settings",
        "math-settings-btn",
        "tebak-settings-btn",
        "contact-form",
        "settings-modal"
      ];
      const missingIds = requiredIds.filter((id) => !document.getElementById(id));
      if (missingIds.length) {
        throw new Error(`Bagian HTML tidak lengkap: ${missingIds.join(", ")}.`);
      }

      const appScript = document.createElement("script");
      appScript.src = "script.js";
      appScript.addEventListener("error", () => {
        console.error("Gagal memuat script.js.");
        showLoadError("Berkas script.js tidak ditemukan.");
      });
      document.body.appendChild(appScript);
    } catch (error) {
      console.error("Gagal memuat bagian halaman Edukids.", error);
      showLoadError(error.message);
    }
  }

  loadApp();
})();
