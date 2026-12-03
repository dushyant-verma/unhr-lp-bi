/**
 * UnHr Landing Page — Interactive 8-Question HR Readiness Check
 *
 * NOTE: The 8 questions and qualification scoring below are configurable DRAFT items
 * pending final UnHr approval.
 */
(function () {
  'use strict';

  /**
   * [DRAFT — Pending UnHr Approval]
   * Each question has `id`, `text`, and `options` with `points` and optional `disqualifies`.
   */
  const DRAFT_QUESTIONS = [
    {
      id: 'q1_team_size',
      text: 'How many full-time or core team members do you currently have?',
      options: [
        { label: 'Fewer than 10 team members', points: 0, disqualifies: true },
        { label: '10–25 team members', points: 2 },
        { label: '26–75 team members', points: 3 },
        { label: '75+ team members', points: 3 }
      ]
    },
    {
      id: 'q2_hr_owner',
      text: 'Who handles day-to-day HR issues, leaves, and escalations today?',
      options: [
        { label: 'Mostly me (Founder / CEO / COO)', points: 3 },
        { label: 'An admin or finance person on the side', points: 2 },
        { label: 'A junior HR executive without a full system', points: 2 },
        { label: 'We already have a full in-house HR team', points: 0, disqualifies: true }
      ]
    },
    {
      id: 'q3_policies',
      text: 'How are leave, WFH, and workplace policies documented?',
      options: [
        { label: 'No written policies — handled case by case', points: 3 },
        { label: 'A few scattered docs, rarely followed', points: 2 },
        { label: 'Clear, written, and followed by everyone', points: 1 }
      ]
    },
    {
      id: 'q4_hiring',
      text: 'What does your hiring and onboarding process look like?',
      options: [
        { label: 'Rushed when someone quits or workload spikes', points: 3 },
        { label: 'Basic interviews, inconsistent onboarding', points: 2 },
        { label: 'Standardised from JD to 90-day onboarding', points: 1 }
      ]
    },
    {
      id: 'q5_appraisals',
      text: 'How do you run performance reviews and appraisals?',
      options: [
        { label: 'Mostly gut feel or annual ad-hoc conversations', points: 3 },
        { label: 'Informal check-ins without clear metrics', points: 2 },
        { label: 'Structured appraisals tied to KPIs and KRAs', points: 1 }
      ]
    },
    {
      id: 'q6_payroll',
      text: 'How confident are you in your monthly payroll and compliance?',
      options: [
        { label: 'Not sure — it stresses me out every month', points: 3 },
        { label: 'Mostly okay, but requires manual follow-ups', points: 2 },
        { label: 'Fully accurate, compliant, and hands-off', points: 1 }
      ]
    },
    {
      id: 'q7_founder_hours',
      text: 'Roughly how many hours a week do you spend on people issues?',
      options: [
        { label: 'More than 8 hours a week', points: 3 },
        { label: '4–8 hours a week', points: 2 },
        { label: 'Under 4 hours a week', points: 1 }
      ]
    },
    {
      id: 'q8_growth_plan',
      text: 'Are you planning to grow your team over the next 6–12 months?',
      options: [
        { label: 'Yes, actively hiring and scaling', points: 3 },
        { label: 'Selective hiring for key roles', points: 2 },
        { label: 'No plans to grow right now', points: 1 }
      ]
    }
  ];

  // Configurable qualification threshold (Draft)
  const QUALIFICATION_THRESHOLD = 10;

  document.addEventListener('DOMContentLoaded', function () {
    const stageEl = document.getElementById('readiness-stage');
    const progressHeaderEl = document.getElementById('readiness-progress-header');
    const stepLabelEl = document.getElementById('readiness-step-label');
    const progressBarEl = document.getElementById('readiness-progressbar');
    const progressFillEl = document.getElementById('readiness-progress-fill');
    const errorEl = document.getElementById('readiness-error');
    const navEl = document.getElementById('readiness-nav');
    const prevBtn = document.getElementById('readiness-prev');
    const nextBtn = document.getElementById('readiness-next');
    const outcomeEl = document.getElementById('readiness-outcome');

    if (!stageEl || !prevBtn || !nextBtn || !outcomeEl) return;

    const questions = (window.UNHR_CONFIG && window.UNHR_CONFIG.readinessQuestions) || DRAFT_QUESTIONS;
    let currentIndex = 0;
    const answers = new Array(questions.length).fill(null);

    function renderQuestion() {
      const q = questions[currentIndex];
      const total = questions.length;
      const pct = ((currentIndex + 1) / total) * 100;

      if (stepLabelEl) stepLabelEl.textContent = 'Question ' + (currentIndex + 1) + ' of ' + total;
      if (progressBarEl) progressBarEl.setAttribute('aria-valuenow', String(currentIndex + 1));
      if (progressFillEl) progressFillEl.style.width = pct + '%';

      errorEl.hidden = true;
      prevBtn.disabled = currentIndex === 0;
      const nextLabelEl = document.getElementById('readiness-next-label');
      if (nextLabelEl) {
        nextLabelEl.textContent = currentIndex === total - 1 ? 'See My Result' : 'Next';
      }

      const screen = document.createElement('div');
      screen.className = 'unhr-question-screen';

      const title = document.createElement('h3');
      title.className = 'unhr-question-title';
      title.textContent = q.text;
      screen.appendChild(title);

      const optionsList = document.createElement('div');
      optionsList.className = 'unhr-options-list';
      optionsList.setAttribute('role', 'radiogroup');
      optionsList.setAttribute('aria-label', q.text);

      q.options.forEach(function (opt, optIdx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'unhr-option-btn' + (answers[currentIndex] === optIdx ? ' is-selected' : '');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(answers[currentIndex] === optIdx));

        btn.innerHTML =
          '<span class="unhr-option-radio" aria-hidden="true"></span>' +
          '<span>' + opt.label + '</span>';

        btn.addEventListener('click', function () {
          answers[currentIndex] = optIdx;
          errorEl.hidden = true;
          optionsList.querySelectorAll('.unhr-option-btn').forEach(function (b, i) {
            const selected = i === optIdx;
            b.classList.toggle('is-selected', selected);
            b.setAttribute('aria-checked', String(selected));
          });
        });

        optionsList.appendChild(btn);
      });

      screen.appendChild(optionsList);
      stageEl.innerHTML = '';
      stageEl.appendChild(screen);
    }

    function evaluateAssessment() {
      let score = 0;
      let maxScore = 0;
      let disqualified = false;
      const summary = [];

      questions.forEach(function (q, idx) {
        const chosenIdx = answers[idx];
        const chosenOpt = q.options[chosenIdx];
        const qMax = Math.max.apply(null, q.options.map(function (o) { return o.points || 0; }));
        maxScore += qMax;

        if (chosenOpt) {
          score += chosenOpt.points || 0;
          if (chosenOpt.disqualifies) disqualified = true;
          summary.push({ id: q.id, question: q.text, answer: chosenOpt.label });
        }
      });

      const qualified = !disqualified && score >= QUALIFICATION_THRESHOLD;
      return { qualified: qualified, score: score, maxScore: maxScore, summary: summary };
    }

    function renderNurtureOutcome(result) {
      const nurtureCfg = (window.UNHR_CONFIG && window.UNHR_CONFIG.nurture) || {};
      const resourcesHtml = (nurtureCfg.resourceLinks || [])
        .map(function (r) {
          return '<li><a href="' + r.url + '" style="text-decoration:underline;">' + r.label + '</a></li>';
        })
        .join('');

      const webinarHtml = nurtureCfg.webinarUrl
        ? '<a href="' + nurtureCfg.webinarUrl + '" class="unhr-btn unhr-btn--primary" target="_blank" rel="noopener">Reserve Seat for Founder Webinar</a>'
        : '<p style="font-size:0.9rem;color:var(--unhr-text-muted);margin-top:8px;"><em>To reserve a seat for the next founder webinar, email <a href="mailto:hi@unhr.in" style="text-decoration:underline;font-weight:600;">hi@unhr.in</a>.</em></p>';

      outcomeEl.innerHTML =
        '<div class="unhr-outcome-box">' +
          '<div class="unhr-outcome-banner unhr-outcome-banner--nurture">' +
            '<h3>Here is your next best step.</h3>' +
            '<p>Based on your current stage, a 1-on-1 People Audit isn\'t the right fit just yet—but we\'d still like to help you build strong people foundations early.</p>' +
          '</div>' +
          '<div style="margin-bottom:22px;">' +
            '<h4 style="margin-bottom:8px;">Invitation: ' + (nurtureCfg.webinarTitle || 'Founder Webinar') + '</h4>' +
            '<p style="color:var(--unhr-text-muted);margin-bottom:14px;">Join our next founder session on setting up simple hiring, policies, and team accountability before complexity hits.</p>' +
            webinarHtml +
          '</div>' +
          '<div>' +
            '<h4 style="margin-bottom:8px;">Helpful Founder Resources</h4>' +
            '<ul style="display:flex;flex-direction:column;gap:8px;padding-left:18px;list-style:disc;">' +
              resourcesHtml +
            '</ul>' +
          '</div>' +
          '<div style="margin-top:24px;">' +
            '<button type="button" class="unhr-btn unhr-btn--ghost" id="readiness-retake-btn">Retake Readiness Check</button>' +
          '</div>' +
        '</div>';

      const retakeBtn = outcomeEl.querySelector('#readiness-retake-btn');
      if (retakeBtn) {
        retakeBtn.addEventListener('click', resetAssessment);
      }

      if (window.UnHrAnalytics) {
        window.UnHrAnalytics.track('readiness_nurture_webinar', { score: result.score });
      }
    }

    function showOutcome() {
      const result = evaluateAssessment();
      progressHeaderEl.hidden = true;
      stageEl.hidden = true;
      navEl.hidden = true;
      errorEl.hidden = true;
      outcomeEl.hidden = false;

      if (result.qualified && window.UnHrBooking) {
        window.UnHrBooking.render(outcomeEl, result);
      } else {
        renderNurtureOutcome(result);
      }
    }

    function resetAssessment() {
      currentIndex = 0;
      answers.fill(null);
      progressHeaderEl.hidden = false;
      stageEl.hidden = false;
      navEl.hidden = false;
      outcomeEl.hidden = true;
      outcomeEl.innerHTML = '';
      renderQuestion();
    }

    prevBtn.addEventListener('click', function () {
      if (currentIndex > 0) {
        currentIndex -= 1;
        renderQuestion();
      }
    });

    nextBtn.addEventListener('click', function () {
      if (answers[currentIndex] === null) {
        errorEl.hidden = false;
        return;
      }

      if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        renderQuestion();
      } else {
        showOutcome();
      }
    });

    renderQuestion();
  });
})();

