/**
 * UnHr Landing Page — Interactive Founder Time Calculator
 * Formula:
 *   Monthly hours = Weekly HR hours × 52 ÷ 12
 *   Monthly opportunity cost = Monthly hours × Hourly value
 * Uses Indian currency formatting (en-IN).
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const weeklySlider = document.getElementById('calc-weekly-hours');
    const hourlySlider = document.getElementById('calc-hourly-value');
    if (!weeklySlider || !hourlySlider) return;

    const weeklyValEl = document.getElementById('calc-weekly-hours-val');
    const hourlyValEl = document.getElementById('calc-hourly-value-val');
    const monthlyHoursEl = document.getElementById('calc-monthly-hours');
    const monthlyCostEl = document.getElementById('calc-monthly-cost');
    const inlineHoursEl = document.getElementById('calc-inline-hours');
    const inlineCostEl = document.getElementById('calc-inline-cost');

    const inrFormatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    });

    function updateSliderTrack(slider) {
      const min = Number(slider.min) || 0;
      const max = Number(slider.max) || 100;
      const val = Number(slider.value);
      const pct = ((val - min) / (max - min)) * 100;
      slider.style.background =
        'linear-gradient(to right, #790FA5 0%, #790FA5 ' +
        pct +
        '%, rgba(255, 255, 255, 0.16) ' +
        pct +
        '%, rgba(255, 255, 255, 0.16) 100%)';
    }

    function recalculate() {
      const weeklyHours = Number(weeklySlider.value);
      const hourlyValue = Number(hourlySlider.value);

      const monthlyHours = (weeklyHours * 52) / 12;
      const monthlyCost = monthlyHours * hourlyValue;

      const formattedHours = Number.isInteger(monthlyHours)
        ? String(monthlyHours)
        : monthlyHours.toFixed(1);
      const formattedCost = inrFormatter.format(Math.round(monthlyCost));

      if (weeklyValEl) {
        weeklyValEl.textContent = weeklyHours + (weeklyHours === 1 ? ' hr / week' : ' hrs / week');
      }
      if (hourlyValEl) {
        hourlyValEl.textContent = inrFormatter.format(hourlyValue) + ' / hr';
      }
      if (monthlyHoursEl) {
        monthlyHoursEl.textContent = formattedHours + ' hrs';
      }
      if (monthlyCostEl) {
        monthlyCostEl.textContent = formattedCost;
      }
      if (inlineHoursEl) {
        inlineHoursEl.textContent = formattedHours;
      }
      if (inlineCostEl) {
        inlineCostEl.textContent = formattedCost;
      }

      updateSliderTrack(weeklySlider);
      updateSliderTrack(hourlySlider);
    }

    let trackedInteraction = false;
    function handleInput() {
      recalculate();
      if (!trackedInteraction && window.UnHrAnalytics) {
        trackedInteraction = true;
        window.UnHrAnalytics.track('calculator_interacted', {
          weekly_hours: Number(weeklySlider.value),
          hourly_value: Number(hourlySlider.value)
        });
      }
    }

    weeklySlider.addEventListener('input', handleInput);
    hourlySlider.addEventListener('input', handleInput);

    // Initial render
    recalculate();
  });
})();

