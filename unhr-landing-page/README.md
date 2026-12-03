# UnHr — Conversion Landing Page

A standalone, responsive, high-converting landing page for **UnHr**, built with semantic HTML5, scoped CSS3, and modular Vanilla JavaScript (ES6+).

**Single Conversion Objective:** Guide founders of companies with 10+ team members to complete the HR Readiness Check and book a **FREE 45-minute People Audit** call.

---

## Directory Structure

```text
unhr-landing-page/
  index.html
  assets/
    images/
      hero-contrast.png
      founder-clarity.png
      team-culture.png
    icons/
    fonts/
  css/
    style.css
    responsive.css
  js/
    main.js
    calculator.js
    booking.js
    readiness-check.js
  README.md
```

---

## Key Features

- **CSS Isolation:** Every selector is scoped under `.unhr-landing`, and all design tokens use `--unhr-*` CSS custom properties so host site styles will not collide.
- **Interactive Founder Time Calculator (`js/calculator.js`):**
  - Calculates `Monthly hours = Weekly HR hours × 52 ÷ 12`
  - Calculates `Monthly opportunity cost = Monthly hours × Hourly value`
  - Formats currency using Indian numbering (`Intl.NumberFormat('en-IN')`).
- **Interactive 8-Question HR Readiness Check (`js/readiness-check.js`):**
  - One question per screen, progress bar, Previous/Next navigation, and answer validation.
  - Draft questions and qualification thresholds are configurable and clearly marked pending UnHr approval.
  - Qualified users proceed to Booking; non-qualified users receive resources and a Founder Webinar invitation.
- **Booking & Integration Hooks (`js/booking.js`):**
  - Supports configurable Calendar embed URL, CRM webhook, Email, and WhatsApp confirmation endpoints.
  - **No fake bookings:** If `UNHR_CONFIG.booking.calendarUrl` is empty, the UI explicitly displays integration-pending mode instead of simulating a confirmed booking.
  - Includes a 3-question post-booking preparation form.
- **Conversion & UTM Tracking (`js/main.js`):**
  - Automatically captures `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, and `utm_content` in `sessionStorage` and attaches them to `UnHrAnalytics.track()` events.

---

## Configuration

Before loading `js/main.js`, define `window.UNHR_CONFIG` to connect live services:

```html
<script>
  window.UNHR_CONFIG = {
    analytics: {
      enabled: true,
      ga4MeasurementId: 'G-XXXXXXXXXX'
    },
    booking: {
      provider: 'zoho_bookings',
      serviceName: 'Free People Audit',
      durationMinutes: 45,
      price: 'Free',
      embedUrl: 'https://your-org.zohobookings.in/portal-embed#/your-service',
      fallbackUrl: 'https://your-org.zohobookings.in/#/your-service',
      verified: true
    },
    crm: {
      provider: 'zoho_bigin',
      nativeBookingsSync: true,
      zohoFlowWebhookUrl: 'https://flow.zoho.in/.../webhook',
      pipelineDealEnabled: true,
      verified: true
    },
    email: {
      provider: 'zoho_bookings_native',
      confirmationEndpoint: '',
      verified: true
    },
    whatsapp: {
      provider: 'zoho_flow',
      confirmationEndpoint: 'https://flow.zoho.in/.../whatsapp',
      verified: true
    },
    nurture: {
      webinarUrl: 'https://example.com/founder-webinar'
    }
  };
</script>
```

---

## Zoho Bookings, Zoho Bigin & Zoho Flow Setup

1. **Zoho Bookings Service:** Create `Free People Audit` (45 minutes, Free) and add custom booking fields for `Company`, `Designation`, `Team size`, `HR readiness score`, `HR challenges`, `UTM source`, `UTM medium`, and `UTM campaign`.
2. **Native Zoho Bookings → Zoho Bigin Integration:** Enable the native integration in Zoho Bookings so confirmed appointments automatically create/update **Contacts** (deduplicated by email/phone) and **Events** (`Appointment date`, `Appointment time`).
3. **Zoho Flow (Pipeline Deals & WhatsApp):** Connect a Zoho Bookings "Appointment Booked / Rescheduled / Cancelled" trigger in Zoho Flow to:
   - Search/upsert the Bigin Contact and create a Pipeline Deal (with duplicate-check by Contact + Service + Date).
   - Trigger WhatsApp confirmation/reminder messages.
4. **Security:** Never place Zoho OAuth access tokens, refresh tokens, or API secrets in `UNHR_CONFIG` or any frontend JS file. All custom API calls must go through Zoho Flow or a server-side endpoint that validates incoming webhook signatures and deduplicates event IDs.

---

## Portability & Integration Guide

### 1. Standalone Static Hosting (Netlify, Vercel, S3, Apache/Nginx)
Upload the entire `unhr-landing-page/` folder to your web root and point your domain or subpath to `index.html`. No build step or Node.js runtime is required.

### 2. Uploading to Another Server
Copy `unhr-landing-page/` to any directory on your server (e.g., `/public_html/people-audit/`). All asset paths (`assets/images/...`, `css/...`, `js/...`) are relative, so it works from root or any subdirectory.

### 3. Integrating into a PHP Website
1. Copy `assets/`, `css/`, and `js/` into your public web directory (e.g., `/assets/unhr/`).
2. Create a PHP file (e.g., `people-audit.php`).
3. Include `css/style.css` and `css/responsive.css` in `<head>` (with updated relative or base URL paths).
4. Paste the `<div class="unhr-landing" id="unhr-landing">...</div>` markup into `<body>`.
5. Include `js/main.js`, `js/calculator.js`, `js/booking.js`, and `js/readiness-check.js` before `</body>`.

### 4. Integrating into WordPress (Custom Page Template)
1. Copy `unhr-landing-page/` assets into your active theme folder, e.g. `wp-content/themes/your-theme/unhr-assets/`.
2. Create `page-people-audit.php` in your theme directory with the template header:
   ```php
   <?php
   /* Template Name: UnHr People Audit Landing Page */
   ?>
   ```
3. Enqueue the scoped stylesheets and scripts using `get_stylesheet_directory_uri()` (or output them directly in a minimal headerless template):
   ```php
   wp_enqueue_style('unhr-style', get_stylesheet_directory_uri() . '/unhr-assets/css/style.css', [], '1.0.0');
   wp_enqueue_style('unhr-responsive', get_stylesheet_directory_uri() . '/unhr-assets/css/responsive.css', ['unhr-style'], '1.0.0');
   wp_enqueue_script('unhr-main', get_stylesheet_directory_uri() . '/unhr-assets/js/main.js', [], '1.0.0', true);
   wp_enqueue_script('unhr-calc', get_stylesheet_directory_uri() . '/unhr-assets/js/calculator.js', ['unhr-main'], '1.0.0', true);
   wp_enqueue_script('unhr-booking', get_stylesheet_directory_uri() . '/unhr-assets/js/booking.js', ['unhr-main'], '1.0.0', true);
   wp_enqueue_script('unhr-readiness', get_stylesheet_directory_uri() . '/unhr-assets/js/readiness-check.js', ['unhr-main', 'unhr-booking'], '1.0.0', true);
   ```
4. Render the `<div class="unhr-landing" id="unhr-landing">...</div>` HTML block inside the template, updating `assets/images/...` paths to `<?php echo esc_url(get_stylesheet_directory_uri() . '/unhr-assets/assets/images/...'); ?>`.
5. In WordPress Admin → **Pages** → **Add New**, select **UnHr People Audit Landing Page** under Page Attributes → Template.

---

## Pending UnHr Content Confirmations

- **Section 08 (People Audit Deliverables):** Marked with `data-editable-block="audit-deliverables"` for final confirmation.
- **Section 10 (Testimonials & Social Proof):** Contains clearly labeled placeholders for client logos, 3 founder testimonials, video testimonial, and before/after transformation story.
- **Section 11 (HR Readiness Check):** Draft 8 questions and qualification threshold in `js/readiness-check.js` (`DRAFT_QUESTIONS`, `QUALIFICATION_THRESHOLD`).
- **Footer:** Privacy Policy, Terms of Service, and Contact details are placeholders.

