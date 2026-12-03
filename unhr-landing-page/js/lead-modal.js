/**
 * UnHr Landing Page — Header CTA Popup Lead Form
 * Handles modal accessibility, Indian mobile & email validation,
 * duplicate submission prevention, UTM attribution, and Zoho Bigin sync.
 */
(function () {
  'use strict';

  const submittedLeadKeys = new Set();

  function loadPersistedLead() {
    try {
      const raw = sessionStorage.getItem('unhr_lead');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  window.UnHrLeadState = loadPersistedLead();

  function normalizeIndianPhone(raw) {
    const cleaned = raw.replace(/[\s\-()]/g, '');
    let digits = cleaned;
    if (digits.startsWith('+91')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('91') && digits.length === 12) {
      digits = digits.slice(2);
    } else if (digits.startsWith('0') && digits.length === 11) {
      digits = digits.slice(1);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return null;
    }
    return '+91' + digits;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  document.addEventListener('DOMContentLoaded', function () {
    const triggerBtn = document.getElementById('unhr-header-cta');
    const modal = document.getElementById('unhr-lead-modal');
    const closeBtn = document.getElementById('unhr-modal-close');
    const formView = document.getElementById('unhr-lead-form-view');
    const successView = document.getElementById('unhr-lead-success-view');
    const form = document.getElementById('unhr-lead-form');
    const nameInput = document.getElementById('lead-full-name');
    const phoneInput = document.getElementById('lead-phone');
    const emailInput = document.getElementById('lead-email');
    const submitBtn = document.getElementById('lead-submit-btn');
    const submitLabel = document.getElementById('lead-submit-label');
    const continueBtn = document.getElementById('lead-continue-btn');

    const errName = document.getElementById('lead-error-name');
    const errPhone = document.getElementById('lead-error-phone');
    const errEmail = document.getElementById('lead-error-email');
    const errSubmit = document.getElementById('lead-error-submit');

    if (!triggerBtn || !modal || !form) return;

    let isSubmitting = false;
    let lastFocusedEl = null;

    function setFieldError(input, errEl, message) {
      if (!input || !errEl) return;
      if (message) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        errEl.textContent = message;
        errEl.hidden = false;
      } else {
        input.classList.remove('is-invalid');
        input.removeAttribute('aria-invalid');
        errEl.textContent = '';
        errEl.hidden = true;
      }
    }

    function clearAllErrors() {
      setFieldError(nameInput, errName, '');
      setFieldError(phoneInput, errPhone, '');
      setFieldError(emailInput, errEmail, '');
      if (errSubmit) {
        errSubmit.textContent = '';
        errSubmit.hidden = true;
      }
    }

    function openModal() {
      lastFocusedEl = document.activeElement;
      clearAllErrors();

      // If lead already submitted in this session, prefill inputs
      const saved = window.UnHrLeadState;
      if (saved) {
        if (saved.fullName && !nameInput.value) nameInput.value = saved.fullName;
        if (saved.phone && !phoneInput.value) phoneInput.value = saved.phone;
        if (saved.email && !emailInput.value) emailInput.value = saved.email;
      }

      modal.hidden = false;
      // Trigger reflow before adding open class for smooth animation
      void modal.offsetWidth;
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';

      window.setTimeout(function () {
        if (nameInput) nameInput.focus();
      }, 60);

      if (window.UnHrAnalytics) {
        window.UnHrAnalytics.track('cta_click', { cta_location: 'header_people_audit_popup' });
      }
    }

    function closeModal() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
      window.setTimeout(function () {
        modal.hidden = true;
      }, 240);

      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus();
      }
    }

    triggerBtn.addEventListener('click', openModal);

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    modal.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        closeModal();
      }
    });

    // Clear field errors on input
    [
      [nameInput, errName],
      [phoneInput, errPhone],
      [emailInput, errEmail]
    ].forEach(function (pair) {
      if (!pair[0]) return;
      pair[0].addEventListener('input', function () {
        setFieldError(pair[0], pair[1], '');
        if (errSubmit) errSubmit.hidden = true;
      });
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      clearAllErrors();

      const fullName = nameInput.value.trim();
      const rawPhone = phoneInput.value.trim();
      const email = emailInput.value.trim();

      let hasError = false;

      if (fullName.length < 2) {
        setFieldError(nameInput, errName, 'Please enter your full name.');
        hasError = true;
      }

      const normalizedPhone = normalizeIndianPhone(rawPhone);
      if (!normalizedPhone) {
        setFieldError(phoneInput, errPhone, 'Please enter a valid 10-digit Indian mobile number (+91 supported).');
        hasError = true;
      }

      if (!isValidEmail(email)) {
        setFieldError(emailInput, errEmail, 'Please enter a valid work email address.');
        hasError = true;
      }

      if (hasError) return;

      const dedupeKey = email.toLowerCase() + '|' + normalizedPhone;
      if (submittedLeadKeys.has(dedupeKey)) {
        // Already submitted identically in this session; move directly to success
        formView.hidden = true;
        successView.hidden = false;
        return;
      }

      const crmCfg = (window.UNHR_CONFIG && window.UNHR_CONFIG.crm) || {};
      if (!crmCfg.verified || !crmCfg.zohoFlowWebhookUrl) {
        errSubmit.innerHTML =
          'Lead capture endpoint is not connected yet. Please reach out to <a href="mailto:hi@unhr.in" style="text-decoration:underline;font-weight:600;">hi@unhr.in</a> or proceed directly to the <a href="#readiness-booking" id="lead-fallback-jump" style="text-decoration:underline;font-weight:600;">HR Readiness Check</a>.';
        errSubmit.hidden = false;
        const jumpLink = document.getElementById('lead-fallback-jump');
        if (jumpLink) {
          jumpLink.addEventListener('click', function () {
            closeModal();
          });
        }
        return;
      }

      isSubmitting = true;
      submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Submitting...';

      const utm = window.UnHrAnalytics ? window.UnHrAnalytics.getUtmParams() : {};

      const payload = {
        eventId: 'lead_' + Date.now(),
        type: 'header_cta_popup_lead',
        biginContact: {
          'Contact Name': fullName,
          Phone: normalizedPhone,
          Email: email,
          'Lead Source': 'Header CTA Popup',
          'UTM Source': utm.utm_source || '',
          'UTM Medium': utm.utm_medium || '',
          'UTM Campaign': utm.utm_campaign || ''
        },
        utm: utm
      };

      try {
        const res = await fetch(crmCfg.zohoFlowWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          throw new Error('Server returned status ' + res.status);
        }

        submittedLeadKeys.add(dedupeKey);
        const leadData = { fullName: fullName, phone: normalizedPhone, email: email, utm: utm };
        window.UnHrLeadState = leadData;
        try {
          sessionStorage.setItem('unhr_lead', JSON.stringify(leadData));
        } catch (storageErr) {
          // Ignore storage restrictions
        }

        if (window.UnHrAnalytics) {
          window.UnHrAnalytics.track('header_lead_submitted', { lead_source: 'Header CTA Popup' });
        }

        formView.hidden = true;
        successView.hidden = false;
        if (continueBtn) continueBtn.focus();
      } catch (err) {
        errSubmit.textContent = 'We could not submit your details right now. Please try again or email hi@unhr.in.';
        errSubmit.hidden = false;
      } finally {
        isSubmitting = false;
        submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Continue to People Audit';
      }
    });

    if (continueBtn) {
      continueBtn.addEventListener('click', function () {
        closeModal();
        const target = document.getElementById('readiness-booking');
        const header = document.getElementById('unhr-header');
        if (target) {
          const offset = header ? header.offsetHeight + 12 : 80;
          const top = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      });
    }
  });
})();

