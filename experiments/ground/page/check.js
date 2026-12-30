// check.js: says so if the page cannot begin. A plain script of its own, for it has to run where the others are not allowed to.
(function () {
  var button = document.getElementById('begin'), line = document.querySelector('#door .small');
  function tell(text) { if (button.disabled) { button.hidden = true; line.textContent = text; } }
  if (location.protocol === 'file:') return tell('This page only works from a web address. Opened as a file, the browser does not let it sound.');
  // Only the scripts count: without the fonts it looks a little different, and that is all.
  addEventListener('error', function (e) { if (e.message || (e.target && e.target.tagName === 'SCRIPT')) tell('A part of the page did not load. Please load the page again.'); }, true);
  setTimeout(function () { if (button.disabled && !button.hidden) line.textContent = 'It is still loading. If nothing happens, please load the page again.'; }, 15000);
})();
