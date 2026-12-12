"use strict";

/*
 * Password fields on the account pages:
 *  - a Show / Hide button ([data-password-toggle], aria-controls = input id)
 *  - on sign up, hints that tick as you type ([data-password-hint])
 *
 * The rules match the server's (AuthController): at least 8 characters,
 * ignoring spaces at either end, and the confirmation must be identical.
 * Buttons start hidden in the HTML, so without JavaScript there's no
 * button that does nothing.
 */

const PASSWORD_MIN_LENGTH = 8;

function passwordLongEnough(password) {
  return password.trim().length >= PASSWORD_MIN_LENGTH;
}

/** null while the confirmation is empty: nothing to say yet. */
function passwordsMatch(password, confirmation) {
  return confirmation === "" ? null : password === confirmation;
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-password-toggle]").forEach((button) => {
    const input = document.getElementById(button.getAttribute("aria-controls"));
    const label = button.querySelector("[data-password-toggle-label]");

    if (!input || !label) {
      return;
    }

    button.hidden = false;

    button.addEventListener("click", () => {
      const show = input.type === "password";

      input.type = show ? "text" : "password";
      button.setAttribute("aria-pressed", show ? "true" : "false");
      label.textContent = show ? "Hide" : "Show";
    });
  });

  const password = document.querySelector("[data-password-input]");
  const confirmation = document.querySelector("[data-password-confirmation]");
  const lengthHint = document.querySelector('[data-password-hint="length"]');
  const matchHint = document.querySelector('[data-password-hint="match"]');

  if (!password || !lengthHint) {
    return;
  }

  function update() {
    lengthHint.classList.toggle("is-met", passwordLongEnough(password.value));

    if (!confirmation || !matchHint) {
      return;
    }

    const match = passwordsMatch(password.value, confirmation.value);

    matchHint.hidden = match === null;
    matchHint.classList.toggle("is-met", match === true);
    matchHint.textContent = match ? "Passwords match" : "Passwords don't match yet";
  }

  password.addEventListener("input", update);
  confirmation?.addEventListener("input", update);
  update();
});
