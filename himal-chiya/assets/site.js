// Himal Chiya shared script: mobile menu, footer year, and the contact form.
// The form opens the visitor email app with the message ready, because this
// static site has no server to receive messages.

(function () {
  "use strict";

  // Footer year fills itself so the shop never shows a stale year.
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Mobile menu button shows and hides the navigation list.
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var navList = document.getElementById("site-nav-list");

  if (header && toggle && navList) {
    toggle.addEventListener("click", function () {
      var isOpen = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.textContent = isOpen ? "Close menu" : "Open menu";
    });

    navList.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Open menu";
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Open menu";
        toggle.focus();
      }
    });
  }

  // Contact form: check the fields, then open the visitor email app with a
  // ready message. Nothing is claimed as sent from this page alone.
  var form = document.getElementById("message-form");
  if (!form) {
    return;
  }

  var status = document.getElementById("form-status");

  function setError(fieldId, message) {
    var errorEl = document.getElementById(fieldId + "-error");
    var field = document.getElementById(fieldId);
    if (errorEl) {
      errorEl.textContent = message;
    }
    if (field) {
      field.setAttribute("aria-invalid", message ? "true" : "false");
    }
    return !message;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var name = document.getElementById("field-name").value.trim();
    var contact = document.getElementById("field-contact").value.trim();
    var message = document.getElementById("field-message").value.trim();
    var group = document.getElementById("field-group").checked;

    var ok = true;
    ok = setError("field-name", name ? "" : "Please tell us your name.") && ok;
    ok =
      setError(
        "field-contact",
        contact ? "" : "Please give a phone number or email where we can reply."
      ) && ok;
    ok =
      setError(
        "field-message",
        message ? "" : "Please write a short message."
      ) && ok;

    if (!ok) {
      status.textContent =
        "Some fields still need attention. Please check the notes above each field.";
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) {
        firstBad.focus();
      }
      return;
    }

    var subject = group ? "Group order question" : "Message from the website";
    var lines = [
      group ? "This message is about a group order." : "This message is about a visit.",
      "Name: " + name,
      "Reply to: " + contact,
      "",
      message,
    ];
    var mailto =
      "mailto:hello@himalchiya.example" +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(lines.join("\n"));

    status.textContent =
      "Your email app will open with the message ready to send. Press send there to deliver it. You can also call us at +977 61 460 000.";
    window.location.href = mailto;
  });

  form.addEventListener("input", function (event) {
    var id = event.target.id;
    if (id && id.indexOf("field-") === 0) {
      setError(id, "");
    }
  });
})();
