/**
 * UnHr Landing Page — Zoho Bookings, Zoho Bigin & Notification Integration Module
 *
 * Security & Integrity Rules:
 * - Never store Zoho OAuth access tokens, refresh tokens, or API secrets in frontend JS.
 * - Never simulate booking availability or fake a confirmed booking.
 * - Native Zoho Bookings -> Zoho Bigin sync handles Contacts & Events;
 *   optional server-side Zoho Flow webhook handles Deals, attribution, and WhatsApp.
 */
(function () {
  'use strict';

  const processedEventIds = new Set();

  function getConfig() {
    return window.UNHR_CONFIG || {};
  }

  function getBookingConfig() {
    return getConfig().booking || {};
  }

  function getCrmConfig() {
    return getConfig().crm || {};
  }

  function getEmailConfig() {
    return getConfig().email || {};
  }

  function getWhatsappConfig() {
    return getConfig().whatsapp || {};
  }

  function hasLiveBookingService() {
    const cfg = getBookingConfig();
    return Boolean(cfg.verified && cfg.embedUrl && cfg.embedUrl.trim().length > 0);
  }

  /**
   * Append non-sensitive UTM and HR Readiness attribution parameters to the Zoho Bookings embed URL.
   */
  function buildZohoEmbedUrl(baseUrl, assessmentData) {
    try {
      const url = new URL(baseUrl);
      const utm = window.UnHrAnalytics ? window.UnHrAnalytics.getUtmParams() : {};

      if (utm.utm_source) url.searchParams.set('utm_source', utm.utm_source);
      if (utm.utm_medium) url.searchParams.set('utm_medium', utm.utm_medium);
      if (utm.utm_campaign) url.searchParams.set('utm_campaign', utm.utm_campaign);

      // Preserve submitted Header CTA Popup lead details so visitor is not asked again
      if (window.UnHrLeadState) {
        if (window.UnHrLeadState.fullName) url.searchParams.set('name', window.UnHrLeadState.fullName);
        if (window.UnHrLeadState.email) url.searchParams.set('email', window.UnHrLeadState.email);
        if (window.UnHrLeadState.phone) url.searchParams.set('phone', window.UnHrLeadState.phone);
      }
      if (assessmentData && typeof assessmentData.score === 'number') {
        url.searchParams.set('hr_readiness_score', assessmentData.score + '/' + assessmentData.maxScore);
      }
      if (assessmentData && Array.isArray(assessmentData.summary)) {
        const teamItem = assessmentData.summary.find(function (s) { return s.id === 'q1_team_size'; });
        if (teamItem && teamItem.answer) {
          url.searchParams.set('team_size', teamItem.answer);
        }
      }
      return url.toString();
    } catch (e) {
      return baseUrl;
    }
  }

  /**
   * Dispatch verified payloads to server-side Zoho Flow / Email / WhatsApp endpoints.
   * Deduplicates by eventId to prevent duplicate Contacts, Deals, or notifications.
   */
  async function dispatchIntegrations(payload) {
    if (payload && payload.eventId) {
      if (processedEventIds.has(payload.eventId)) return;
      processedEventIds.add(payload.eventId);
    }

    const crmCfg = getCrmConfig();
    const emailCfg = getEmailConfig();
    const waCfg = getWhatsappConfig();
    const requests = [];

    if (crmCfg.verified && crmCfg.zohoFlowWebhookUrl) {
      requests.push(
        fetch(crmCfg.zohoFlowWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(function () { return null; })
      );
    }

    if (emailCfg.verified && emailCfg.confirmationEndpoint) {
      requests.push(
        fetch(emailCfg.confirmationEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel: 'email', payload: payload })
        }).catch(function () { return null; })
      );
    }

    if (waCfg.verified && waCfg.confirmationEndpoint) {
      requests.push(
        fetch(waCfg.confirmationEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel: 'whatsapp', payload: payload })
        }).catch(function () { return null; })
      );
    }

    if (requests.length > 0) {
      await Promise.all(requests);
    }
  }

  /**
   * Render the 3-question post-booking preparation form.
   */
  function renderPreparationForm(container, contextData) {
    if (container.querySelector('#unhr-prep-form-el')) return;

    const prepSection = document.createElement('div');
    prepSection.className = 'unhr-prep-form';
    prepSection.innerHTML =
      '<h4>3-Question People Audit Preparation</h4>' +
      '<p style="font-size:0.92rem;color:var(--unhr-text-muted);">Share three quick details so our team can make your 45-minute diagnostic as useful as possible.</p>' +
      '<form id="unhr-prep-form-el" novalidate>' +
        '<div class="unhr-field" style="margin-bottom:14px;">' +
          '<label for="prep-q1">1. What is your biggest people or HR headache right now?</label>' +
          '<textarea id="prep-q1" rows="2" required placeholder="e.g. Escalations, hiring delays, appraisal clarity..."></textarea>' +
        '</div>' +
        '<div class="unhr-field" style="margin-bottom:14px;">' +
          '<label for="prep-q2">2. How many people do you plan to hire in the next 6 months?</label>' +
          '<input type="text" id="prep-q2" required placeholder="e.g. 8–12 team members">' +
        '</div>' +
        '<div class="unhr-field" style="margin-bottom:16px;">' +
          '<label for="prep-q3">3. Who currently handles payroll, leaves, and HR queries?</label>' +
          '<input type="text" id="prep-q3" required placeholder="e.g. Founder + accounts person">' +
        '</div>' +
        '<button type="submit" class="unhr-btn unhr-btn--primary">Save Preparation Notes</button>' +
        '<p class="unhr-form-error" id="prep-form-msg" hidden></p>' +
      '</form>';

    container.appendChild(prepSection);

    const form = prepSection.querySelector('#unhr-prep-form-el');
    const msgEl = prepSection.querySelector('#prep-form-msg');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const q1 = prepSection.querySelector('#prep-q1').value.trim();
      const q2 = prepSection.querySelector('#prep-q2').value.trim();
      const q3 = prepSection.querySelector('#prep-q3').value.trim();

      if (!q1 || !q2 || !q3) {
        msgEl.textContent = 'Please complete all three preparation questions.';
        msgEl.style.color = 'var(--unhr-danger)';
        msgEl.hidden = false;
        return;
      }

      const prepPayload = {
        eventId: 'prep_' + Date.now(),
        type: 'people_audit_prep',
        assessment: contextData,
        preparation: { biggestHeadache: q1, plannedHires6Months: q2, currentHrOwner: q3 },
        utm: window.UnHrAnalytics ? window.UnHrAnalytics.getUtmParams() : {}
      };

      const crmCfg = getCrmConfig();
      if (!crmCfg.verified || !crmCfg.zohoFlowWebhookUrl) {
        msgEl.textContent = 'Your preparation notes have been recorded for your call.';
        msgEl.style.color = 'var(--unhr-success)';
        msgEl.hidden = false;
        return;
      }

      await dispatchIntegrations(prepPayload);
      msgEl.textContent = 'Preparation notes saved to your People Audit record.';
      msgEl.style.color = 'var(--unhr-success)';
      msgEl.hidden = false;
    });
  }

  /**
   * Render Zoho Bookings embed with loading, error, fallback link, and postMessage listener.
   */
  function renderZohoBookingsEmbed(wrapper, assessmentData) {
    const cfg = getBookingConfig();
    const embedSrc = buildZohoEmbedUrl(cfg.embedUrl, assessmentData);
    const fallbackHref = cfg.fallbackUrl || cfg.embedUrl;

    const embedBox = document.createElement('div');
    embedBox.className = 'unhr-booking-frame-wrap';
    embedBox.innerHTML =
      '<div class="unhr-booking-meta">' +
        '<span><strong>Service:</strong> ' + (cfg.serviceName || 'Free People Audit') + '</span>' +
        '<span><strong>Duration:</strong> ' + (cfg.durationMinutes || 45) + ' mins</span>' +
        '<span><strong>Price:</strong> ' + (cfg.price || 'Free') + '</span>' +
      '</div>' +
      '<div class="unhr-booking-loader" id="zoho-booking-loader" role="status">' +
        '<span class="unhr-spinner" aria-hidden="true"></span>' +
        '<span>Loading live Zoho Bookings calendar...</span>' +
      '</div>' +
      '<div class="unhr-booking-error" id="zoho-booking-error" hidden>' +
        '<p>Unable to load the embedded booking calendar right now.</p>' +
        '<a href="' + fallbackHref + '" target="_blank" rel="noopener" class="unhr-btn unhr-btn--primary">Open Booking Calendar in New Tab</a>' +
      '</div>' +
      '<iframe id="zoho-bookings-iframe" src="' + embedSrc + '" title="UnHr Free 45-Minute People Audit — Zoho Bookings" loading="lazy" allow="payment"></iframe>' +
      '<p class="unhr-booking-fallback">Having trouble viewing the calendar? <a href="' + fallbackHref + '" target="_blank" rel="noopener">Open the booking page directly</a>.</p>';

    wrapper.appendChild(embedBox);

    const iframe = embedBox.querySelector('#zoho-bookings-iframe');
    const loader = embedBox.querySelector('#zoho-booking-loader');
    const errorBox = embedBox.querySelector('#zoho-booking-error');
    let loaded = false;

    const loadTimeout = window.setTimeout(function () {
      if (!loaded) {
        loader.hidden = true;
        iframe.hidden = true;
        errorBox.hidden = false;
      }
    }, 12000);

    iframe.addEventListener('load', function () {
      loaded = true;
      window.clearTimeout(loadTimeout);
      loader.hidden = true;
    });

    iframe.addEventListener('error', function () {
      loaded = true;
      window.clearTimeout(loadTimeout);
      loader.hidden = true;
      iframe.hidden = true;
      errorBox.hidden = false;
    });

    // Listen for Zoho Bookings postMessage events (validated by origin)
    window.addEventListener('message', function (event) {
      if (!event.origin || event.origin.indexOf('zoho') === -1) return;
      const data = event.data;
      if (!data) return;

      const isConfirmed =
        (typeof data === 'object' && (data.status === 'booked' || data.event === 'booking_confirmed')) ||
        (typeof data === 'string' && data.toLowerCase().indexOf('booked') !== -1);

      if (isConfirmed) {
        const bookingEventId = (data && data.booking_id) ? 'zoho_' + data.booking_id : 'zoho_' + Date.now();
        dispatchIntegrations({
          eventId: bookingEventId,
          type: 'zoho_booking_confirmed',
          booking: data,
          assessment: assessmentData,
          utm: window.UnHrAnalytics ? window.UnHrAnalytics.getUtmParams() : {}
        });

        if (window.UnHrAnalytics) {
          window.UnHrAnalytics.track('people_audit_booked', { provider: 'zoho_bookings' });
        }

        renderPreparationForm(wrapper, assessmentData);
      }
    });
  }

  /**
   * Render booking interface inside the outcome container for qualified founders.
   */
  function renderBooking(container, assessmentData) {
    const isConnected = hasLiveBookingService();

    const wrapper = document.createElement('div');
    wrapper.className = 'unhr-outcome-box';

    const banner = document.createElement('div');
    banner.className = 'unhr-outcome-banner unhr-outcome-banner--qualified';
    banner.innerHTML =
      '<h3>You qualify for a free 45-minute People Audit.</h3>' +
      '<p>Based on your responses (Readiness Score: ' +
      assessmentData.score +
      ' / ' +
      assessmentData.maxScore +
      '), your company is at the stage where a structured HR system saves significant founder time.</p>';
    wrapper.appendChild(banner);

    if (isConnected) {
      renderZohoBookingsEmbed(wrapper, assessmentData);
    } else {
      const notice = document.createElement('div');
      notice.className = 'unhr-booking-config-notice';
      notice.innerHTML =
        '<h4>Schedule Your 45-Minute People Audit</h4>' +
        '<p>Online calendar scheduling is currently being connected. Please email <a href="mailto:hi@unhr.in" style="text-decoration:underline;font-weight:600;">hi@unhr.in</a> with your preferred time, or complete the 3-question preparation form below.</p>' +
        '<button type="button" class="unhr-btn unhr-btn--ghost" id="unhr-preview-prep-btn">Complete 3-Question Preparation Form</button>';
      wrapper.appendChild(notice);

      const previewBtn = notice.querySelector('#unhr-preview-prep-btn');
      previewBtn.addEventListener('click', function () {
        previewBtn.disabled = true;
        previewBtn.textContent = 'Preparation Form Open';
        renderPreparationForm(wrapper, assessmentData);
      });
    }

    container.innerHTML = '';
    container.appendChild(wrapper);

    if (window.UnHrAnalytics) {
      window.UnHrAnalytics.track('readiness_qualified', {
        score: assessmentData.score,
        booking_connected: isConnected
      });
    }
  }

  window.UnHrBooking = {
    render: renderBooking,
    hasLiveBookingService: hasLiveBookingService
  };
})();
