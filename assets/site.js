(function () {
  'use strict';

  function applyFilter(filter) {
    var filtersEl = document.querySelector('.filters');
    if (!filtersEl) return;
    var buttons = filtersEl.querySelectorAll('[data-filter]');
    var stories = document.querySelectorAll('.story');
    var status = document.getElementById('filter-status');
    var shown = 0;

    buttons.forEach(function (other) {
      other.setAttribute('aria-pressed', String(other.getAttribute('data-filter') === filter));
    });
    stories.forEach(function (story) {
      var match = filter === 'all' || story.getAttribute('data-section') === filter;
      story.hidden = !match;
      if (match) shown += 1;
    });
    if (status) status.textContent = 'Showing ' + shown + ' stories';
  }

  var filtersEl = document.querySelector('.filters');
  if (filtersEl) {
    filtersEl.addEventListener('click', function (ev) {
      var button = ev.target.closest('[data-filter]');
      if (!button) return;
      applyFilter(button.getAttribute('data-filter') || 'all');
    });
  }

  window.PortfolioNav = {
    applyFilter: applyFilter,
  };
})();
