// The early-access form. It appears only when the form has an address to send to;
// until then the page shows the email address instead.
(function () {
  var form = document.getElementById('signup');
  if (!form || !form.dataset.endpoint) return;
  var note = document.getElementById('signup-status');
  form.hidden = false;
  form.onsubmit = function (e) {
    e.preventDefault();
    var button = form.querySelector('button');
    button.disabled = true;
    note.textContent = 'Sending…';
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error();
        form.reset();
        note.textContent = 'Thank you. We will write to you.';
      })
      .catch(function () { note.textContent = 'That did not send. Please email us instead.'; })
      .then(function () { button.disabled = false; });
  };
})();
