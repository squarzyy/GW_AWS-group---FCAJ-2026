import "./AuthModal.css";

const messages = { ranked: "Sign in to enter Ranked Mode and compete on the leaderboard.", rankedGameplay: "Sign in to access Ranked gameplay.", multiplayer: "Sign in to play Multiplayer.", leaderboard: "Sign in to view the leaderboard.", profile: "Sign in to access your profile.", editProfile: "Sign in to edit your profile." };

function ArrowIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <path d="M4 12H20M13 5L20 12L13 19"/>
    </svg>
  `;
}

function CloseIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M6 6L18 18M18 6L6 18"/>
    </svg>
  `;
}

export function AuthModal(target, onCancel) {
  const isRanked = target === "ranked" || target === "rankedGameplay";
  const modal = document.createElement("div");

  modal.className = "modal-backdrop pmb-auth-backdrop";

  modal.innerHTML = `
    <section class="pmb-auth-modal ${isRanked ? "pmb-auth-ranked" : ""}" role="dialog" aria-modal="true" aria-labelledby="pmb-auth-title">

      <div class="pmb-auth-header">
        <span>${isRanked ? "RANKED / ACCESS" : "PLAYER / ACCESS"}</span>

        <button type="button" class="pmb-auth-close" aria-label="Close">
          ${CloseIcon()}
        </button>
      </div>

      <h2 id="pmb-auth-title">LOGIN <span>REQUIRED</span></h2>

      <p>${messages[target] || "Please sign in to continue."}</p>

      <div class="pmb-auth-actions">

        <button type="button" class="pmb-auth-button pmb-auth-primary" data-action="go-login">
          <span>LOG IN</span>
          ${ArrowIcon()}
        </button>

        <button type="button" class="pmb-auth-button pmb-auth-secondary" data-page="register">
          <span>CREATE ACCOUNT</span>
          ${ArrowIcon()}
        </button>

      </div>

    </section>
  `;

  function close() {
    modal.remove();
    onCancel?.();
  }

  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest(".pmb-auth-close")) {
      close();
    }
  });

  return modal;
}