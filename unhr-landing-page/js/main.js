/**
 * UnHr Landing Page — Core Configuration, Navigation, Analytics & UI Interactions
 * Scoped and portable Vanilla ES6+ module.
 */
(function () {
  'use strict';

  /**
   * Central configuration object.
   * Override window.UNHR_CONFIG before loading this script to customize integrations
   * when embedding into WordPress, PHP, or another host website.
   */
  const DEFAULT_CONFIG = {
    analytics: {
      enabled: true,
      ga4MeasurementId: '', // e.g. 'G-XXXXXXXXXX'
      onEvent: null // Optional custom callback: (eventName, payload) => {}
    },
    booking: {
      provider: 'zoho_bookings',
      serviceName: 'Free People Audit',
      durationMinutes: 45,
      price: 'Free',
      // Paste the Zoho Bookings-generated embed URL and direct fallback URL once verified.
      // Never mark verified: true or simulate availability until live Zoho Bookings is connected.
      embedUrl: '',
      fallbackUrl: '',
      verified: false
    },
    crm: {
      provider: 'zoho_bigin',
      nativeBookingsSync: true,
      // Server-side/Zoho Flow webhook endpoint (never place OAuth tokens or secrets in frontend JS).
      zohoFlowWebhookUrl: '',
      pipelineDealEnabled: false,
      verified: false
    },
    email: {
      provider: 'zoho_bookings_native',
      confirmationEndpoint: '',
      verified: false
    },
    whatsapp: {
      provider: 'zoho_flow',
      confirmationEndpoint: '',
      verified: false
    },
    nurture: {
      webinarUrl: '',
      webinarTitle: 'Founder Webinar: Building Systems Before You Scale',
      resourceLinks: [
        { label: 'Founder HR Foundations Checklist', url: '#readiness-booking' },
        { label: 'When to Transition from Founder-Run HR', url: '#readiness-booking' }
      ]
    }
  };

  window.UNHR_CONFIG = Object.assign({}, DEFAULT_CONFIG, window.UNHR_CONFIG || {});

  /**
   * Capture & persist UTM parameters for conversion attribution.
   */
  function getUtmParams() {
    const params = new URLSearchParams(window.location.search);
    const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    const captured = {};

    utmKeys.forEach((key) => {
      const val = params.get(key);
      if (val) {
        captured[key] = val;
        try {
          sessionStorage.setItem('unhr_' + key, val);
        } catch (e) {
          // Ignore storage restrictions
        }
      } else {
        try {
          const saved = sessionStorage.getItem('unhr_' + key);
          if (saved) captured[key] = saved;
        } catch (e) {
          // Ignore storage restrictions
        }
      }
    });

    return captured;
  }

  /**
   * Track conversion & engagement events cleanly.
   */
  function trackEvent(eventName, payload) {
    const cfg = window.UNHR_CONFIG.analytics || {};
    if (!cfg.enabled) return;

    const eventData = Object.assign(
      {
        event: eventName,
        timestamp: new Date().toISOString(),
        utm: getUtmParams()
      },
      payload || {}
    );

    if (typeof window.gtag === 'function' && cfg.ga4MeasurementId) {
      window.gtag('event', eventName, eventData);
    }

    if (typeof window.dataLayer !== 'undefined' && Array.isArray(window.dataLayer)) {
      window.dataLayer.push(eventData);
    }

    if (typeof cfg.onEvent === 'function') {
      cfg.onEvent(eventName, eventData);
    }
  }

  window.UnHrAnalytics = {
    track: trackEvent,
    getUtmParams: getUtmParams
  };

  document.addEventListener('DOMContentLoaded', function () {
    const root = document.getElementById('unhr-landing');
    if (!root) return;

    // Footer year
    const yearEl = document.getElementById('unhr-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Sticky Header scroll state
    const header = document.getElementById('unhr-header');
    function updateHeaderScroll() {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 16);
    }
    window.addEventListener('scroll', updateHeaderScroll, { passive: true });
    updateHeaderScroll();

    // Mobile Hamburger Menu
    const hamburger = document.getElementById('unhr-hamburger');
    const mobileMenu = document.getElementById('unhr-mobile-menu');
    if (hamburger && mobileMenu) {
      hamburger.addEventListener('click', function () {
        const isOpen = hamburger.getAttribute('aria-expanded') === 'true';
        hamburger.setAttribute('aria-expanded', String(!isOpen));
        mobileMenu.hidden = isOpen;
      });

      mobileMenu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          hamburger.setAttribute('aria-expanded', 'false');
          mobileMenu.hidden = true;
        });
      });
    }

    // Smooth Anchor Navigation + CTA Tracking
    root.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          const headerOffset = header ? header.offsetHeight + 12 : 80;
          const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }

        const ctaName = anchor.getAttribute('data-cta');
        if (ctaName) {
          trackEvent('cta_click', { cta_location: ctaName, destination: href });
        }
      });
    });

    // Interactive Pain-Point Cards (Section 02)
    const painCards = root.querySelectorAll('[data-pain-card]');
    const painCountEl = document.getElementById('unhr-pain-count');
    function updatePainCount() {
      const count = root.querySelectorAll('[data-pain-card].is-ticked').length;
      if (painCountEl) painCountEl.textContent = String(count);
    }

    painCards.forEach(function (card) {
      function toggleCard() {
        const ticked = card.classList.toggle('is-ticked');
        card.setAttribute('aria-checked', String(ticked));
        updatePainCount();
      }
      card.addEventListener('click', toggleCard);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCard();
        }
      });
    });

    // Accessible FAQ Accordion (Section 12 — Multi-open + smooth CSS grid transition matching reference)
    const faqTriggers = root.querySelectorAll('.unhr-faq-trigger');
    faqTriggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
        const item = trigger.closest('.unhr-faq-item');

        trigger.setAttribute('aria-expanded', String(!isExpanded));
        if (item) {
          item.classList.toggle('is-open', !isExpanded);
        }
      });
    });

    // Scroll-triggered Reveal Animations (IntersectionObserver)
    const revealEls = root.querySelectorAll('[data-reveal]');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
    } else {
      const revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              const delay = entry.target.getAttribute('data-reveal-delay');
              if (delay) {
                entry.target.style.transitionDelay = delay + 'ms';
              }
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );

      revealEls.forEach(function (el) {
        revealObserver.observe(el);
      });
    }

    // Persistent Sticky Bottom Conversion Bar: hide when Hero, Readiness/Booking, or Footer is visible
    const stickyBar = document.getElementById('unhr-sticky-bar');
    const heroSection = document.getElementById('hero');
    const readinessSection = document.getElementById('readiness-booking');
    const footerSection = document.getElementById('unhr-footer');

    if (stickyBar && 'IntersectionObserver' in window) {
      const blockingSections = new Set();
      const stickyObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              blockingSections.add(entry.target);
            } else {
              blockingSections.delete(entry.target);
            }
          });
          stickyBar.classList.toggle('is-hidden', blockingSections.size > 0);
        },
        { threshold: 0.08 }
      );

      if (heroSection) stickyObserver.observe(heroSection);
      if (readinessSection) stickyObserver.observe(readinessSection);
      if (footerSection) stickyObserver.observe(footerSection);
    }

    // Reusable Continuous Logo Marquee (Section 10 — seamless loop + touch pause)
    root.querySelectorAll('[data-logo-marquee]').forEach(function (marquee) {
      const track = marquee.querySelector('.unhr-logo-marquee__track');
      const group = marquee.querySelector('.unhr-logo-marquee__group');
      if (!track || !group) return;

      const clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);

      marquee.addEventListener(
        'touchstart',
        function () {
          marquee.classList.add('is-paused');
        },
        { passive: true }
      );
      marquee.addEventListener(
        'touchend',
        function () {
          marquee.classList.remove('is-paused');
        },
        { passive: true }
      );
      marquee.addEventListener(
        'touchcancel',
        function () {
          marquee.classList.remove('is-paused');
        },
        { passive: true }
      );
    });

    // Initialize UTM capture on load
    getUtmParams();
  });
})();

