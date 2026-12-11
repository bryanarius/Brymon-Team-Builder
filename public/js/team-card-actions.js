"use strict";

/*
 * Like and bookmark buttons on team cards (dashboard and profiles; see
 * app/Views/teams/_card.php). One listener on the document handles every
 * card. The same team can be in more than one dashboard section, so every
 * card for it is updated, not just the one clicked.
 */

const TEAM_CARD_ACTIONS = {
  like: { countKey: "like_count", noun: "like" },
  bookmark: { countKey: "bookmark_count", noun: "bookmark" },
};

/**
 * The endpoint for a click: "like" on an unliked card, "unlike" on a liked
 * one, and the same for bookmarks.
 */
function teamCardActionUrl(teamId, action, currentlyActive) {
  return `/teams/${encodeURIComponent(teamId)}/${currentlyActive ? "un" : ""}${action}`;
}

function showTeamCardAction(button, active, count) {
  const { noun } = TEAM_CARD_ACTIONS[button.dataset.teamCardAction];
  const icon = button.querySelector("i");

  button.setAttribute("aria-pressed", active ? "true" : "false");
  button.classList.toggle("is-active", active);
  icon.classList.toggle("fa-solid", active);
  icon.classList.toggle("fa-regular", !active);
  button.querySelector("[data-team-card-count]").textContent = String(count);
  button.querySelector("[data-team-card-noun]").textContent =
    count === 1 ? noun : `${noun}s`;
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-team-card-action]");

  if (!button || button.disabled) {
    return;
  }

  const action = button.dataset.teamCardAction;
  const teamId = button.dataset.teamId;
  const currentlyActive = button.getAttribute("aria-pressed") === "true";
  const sameButtons = document.querySelectorAll(
    `[data-team-card-action="${action}"][data-team-id="${CSS.escape(teamId)}"]`,
  );

  sameButtons.forEach((sameButton) => {
    sameButton.disabled = true;
  });

  try {
    const response = await fetch(
      teamCardActionUrl(teamId, action, currentlyActive),
      {
        method: "POST",
        headers: { "X-CSRF-Token": window.BRYMON_CSRF_TOKEN },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong. Try again.");
    }

    const count = Number(data[TEAM_CARD_ACTIONS[action].countKey]);

    sameButtons.forEach((sameButton) => {
      showTeamCardAction(sameButton, !currentlyActive, count);
    });
  } catch (error) {
    if (typeof window.showToast === "function") {
      window.showToast(error.message, { type: "error" });
    }
  } finally {
    sameButtons.forEach((sameButton) => {
      sameButton.disabled = false;
    });
  }
});
