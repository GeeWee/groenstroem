import Modal from "bootstrap/js/dist/modal";
import Cookies from "js-cookie";

const CONSENT_COOKIE = "allowCookies";

// Asks for cookie consent once and remembers the answer for a year.
function setUpCookieConsent() {
  const element = document.getElementById("cookie-consent");
  if (!element || Cookies.get(CONSENT_COOKIE) !== undefined) return;

  const modal = new Modal(element);
  element.querySelectorAll("[data-consent]").forEach((button) => {
    button.addEventListener("click", () => {
      Cookies.set(CONSENT_COOKIE, button.dataset.consent, {
        expires: 365,
        sameSite: "lax",
      });
      modal.hide();
    });
  });
  modal.show();
}

setUpCookieConsent();
