/* Book a demo: date and time first, then name, email, mobile, city and guests. */
(function () {
  'use strict';

  var host = location.hostname;
  var local = host === 'localhost' || host === '127.0.0.1' || host.slice(-10) === '.localhost';
  function api(path) {
    if (local) return path;
    if (window.GrowEzyAppUrl && typeof window.GrowEzyAppUrl.resolveApi === 'function') {
      return window.GrowEzyAppUrl.resolveApi(path);
    }
    return 'https://app.growezy.in' + path;
  }

  var WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var root = document.createElement('div');
  root.className = 'demo-dlg';
  root.id = 'book-demo';
  root.innerHTML =
    '<div class="demo-dlg__panel" role="dialog" aria-modal="true" aria-labelledby="demo-h">' +
      '<button type="button" class="demo-dlg__x" data-demo-close aria-label="Close">×</button>' +
      '<div class="demo-book">' +
        '<aside class="demo-side">' +
          '<img class="demo-side__logo" src="images/growezy-logo.png" alt="GrowEzy" width="480" height="87">' +
          '<h2 id="demo-h">Book a demo</h2>' +
          '<ul class="demo-side__meta">' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/></svg>60 min</li>' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 10l4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.9L15 14"/><rect x="3" y="7" width="12" height="10" rx="2"/></svg>Google Meet</li>' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>Asia/Kolkata</li>' +
          '</ul>' +
          '<div class="demo-side__when" data-when hidden></div>' +
        '</aside>' +
        '<div class="demo-main" data-main>' +
          '<div class="demo-cal" data-cal></div>' +
          '<div class="demo-slots" data-slots></div>' +
          '<form class="demo-form" id="demo-form" hidden novalidate>' +
            '<h3>Your details</h3>' +
            '<div class="demo-form__grid">' +
              '<label>Name<input name="name" autocomplete="name" required maxlength="120" placeholder="Rahul Sharma"></label>' +
              '<label>Email<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="you@agency.in"></label>' +
              '<label>Mobile<input name="mobile" type="tel" inputmode="numeric" autocomplete="tel" required placeholder="10-digit mobile"></label>' +
              '<label>City<input name="city" autocomplete="address-level2" required maxlength="80" placeholder="Mumbai"></label>' +
              '<label class="is-wide">Notes<textarea name="notes" maxlength="2000" placeholder="Anything we should know before the call"></textarea></label>' +
              '<div class="is-wide demo-guests" data-guests>' +
                '<span>Guests</span>' +
                '<button type="button" class="demo-add" data-add-guest>Add a guest</button>' +
              '</div>' +
            '</div>' +
            '<p class="demo-status">We use your details and any guest emails to arrange the demo and send invitations. Only add guests you are authorised to invite, and do not include policyholder data in your notes. See our <a href="legal/privacy-policy.html">Privacy Policy</a>.</p>' +
            '<input class="demo-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
            '<div class="demo-form__foot">' +
              '<button type="button" class="demo-back" data-back>Back</button>' +
              '<p class="demo-status" data-status role="status"></p>' +
              '<button type="submit" class="demo-go">Confirm</button>' +
            '</div>' +
          '</form>' +
          '<div class="demo-done" data-done hidden>' +
            '<h3>You are booked</h3>' +
            '<p data-done-copy></p>' +
            '<p><button type="button" class="demo-go" data-demo-close>Done</button></p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  var form = root.querySelector('#demo-form');
  var main = root.querySelector('[data-main]');
  var cal = root.querySelector('[data-cal]');
  var slotsEl = root.querySelector('[data-slots]');
  var whenEl = root.querySelector('[data-when]');
  var statusEl = root.querySelector('[data-status]');
  var done = root.querySelector('[data-done]');
  var doneCopy = root.querySelector('[data-done-copy]');
  var guestsEl = root.querySelector('[data-guests]');
  var submitBtn = form.querySelector('[type="submit"]');
  var days = {};
  var monthCursor = '';
  var selectedDate = '';
  var selectedStart = '';
  var busy = false;
  var lastFocus = null;

  function todayKey() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function shift(key, n) {
    var p = key.split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.toISOString().slice(0, 10);
  }
  function weekday(key) {
    var name = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(new Date(key + 'T12:00:00+05:30'));
    return { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[name];
  }
  function monthTitle(key) {
    return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', month: 'long', year: 'numeric' }).format(new Date(key + 'T12:00:00+05:30'));
  }
  function dayTitle(key) {
    return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(key + 'T12:00:00+05:30'));
  }
  function clock(iso) {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(new Date(iso)).replace(/\u202f/g, ' ').toLowerCase();
  }
  function rangeLabel(slot) {
    return clock(slot.start) + ' – ' + clock(slot.end);
  }
  function say(text, kind) {
    statusEl.textContent = text || '';
    statusEl.className = 'demo-status' + (kind ? ' is-' + kind : '');
  }
  function selectedSlot() {
    return ((days[selectedDate] || []).filter(function (s) { return s.start === selectedStart; })[0]) || null;
  }

  function showTime() {
    form.hidden = true;
    done.hidden = true;
    cal.hidden = false;
    slotsEl.hidden = false;
    main.classList.remove('is-form');
  }
  function showForm() {
    cal.hidden = true;
    slotsEl.hidden = true;
    done.hidden = true;
    form.hidden = false;
    main.classList.add('is-form');
    var slot = selectedSlot();
    whenEl.hidden = false;
    whenEl.innerHTML = '<b>' + dayTitle(selectedDate) + '</b>' + (slot ? rangeLabel(slot) : '');
  }
  function showDone(text) {
    form.hidden = true;
    cal.hidden = true;
    slotsEl.hidden = true;
    done.hidden = false;
    main.classList.add('is-form');
    doneCopy.textContent = text;
  }

  function renderSlots() {
    var list = selectedDate ? days[selectedDate] : null;
    var head = '<div class="demo-slots__top"><strong>' + (selectedDate ? dayTitle(selectedDate) : 'Time') + '</strong></div>';
    if (!selectedDate) {
      slotsEl.innerHTML = head + '<p class="demo-note">Demos are on Tuesday and Thursday, 3:30 pm – 4:30 pm. Each time has 5 seats.</p>';
      return;
    }
    if (!list || !list.length) {
      slotsEl.innerHTML = head + '<p class="demo-note">No seats this day.</p>';
      return;
    }
    var html = head + '<div class="demo-slotlist">';
    list.forEach(function (slot) {
      var full = slot.seatsRemaining < 1;
      var seats = full ? 'Full' : (slot.seatsRemaining + ' of ' + slot.seatsTotal + ' left');
      html += '<button type="button" class="demo-slot' + (slot.start === selectedStart ? ' is-selected' : '') + '" data-start="' + slot.start + '"' + (full ? ' disabled' : '') + '><span>' + rangeLabel(slot) + '</span><small>' + seats + '</small></button>';
    });
    slotsEl.innerHTML = html + '</div>';
  }

  function renderCal() {
    var today = todayKey();
    var first = monthCursor.slice(0, 8) + '01';
    var lead = weekday(first);
    var cells = '';
    var i;
    for (i = 0; i < lead; i++) cells += '<span></span>';
    for (var day = first; day.slice(0, 7) === first.slice(0, 7); day = shift(day, 1)) {
      var past = day < today;
      var open = !past && days[day] && days[day].some(function (s) { return s.seatsRemaining > 0; });
      var cls = 'demo-day' + (open ? ' is-open' : '') + (day === selectedDate ? ' is-selected' : '') + (day === today ? ' is-today' : '');
      cells += '<button type="button" class="' + cls + '" data-date="' + day + '"' + (open ? '' : ' disabled') + '>' + Number(day.slice(8)) + '</button>';
    }
    var horizon = shift(today, 60);
    cal.innerHTML =
      '<div class="demo-cal__nav"><strong>' + monthTitle(first) + '</strong><div class="demo-cal__nav-btns">' +
      '<button type="button" data-month="-1"' + (monthCursor.slice(0, 7) <= today.slice(0, 7) ? ' disabled' : '') + ' aria-label="Previous month">‹</button>' +
      '<button type="button" data-month="1"' + (shift(first, 32).slice(0, 7) > horizon.slice(0, 7) ? ' disabled' : '') + ' aria-label="Next month">›</button></div></div>' +
      '<div class="demo-cal__week">' + WEEK.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="demo-cal__days">' + cells + '</div>';
  }

  function load() {
    var today = todayKey();
    slotsEl.innerHTML = '<p class="demo-note">Loading open times…</p>';
    return fetch(api('/support/demo-slots') + '?from=' + today + '&to=' + shift(today, 60))
      .then(function (r) { if (!r.ok) throw new Error('slots'); return r.json(); })
      .then(function (data) {
        days = {};
        (data.days || []).forEach(function (day) { days[day.date] = day.slots || []; });
        renderCal();
        renderSlots();
      })
      .catch(function () {
        cal.innerHTML = '';
        slotsEl.innerHTML = '<p class="demo-note">Could not load times. Please try again.</p>';
      });
  }

  function addGuest(value) {
    var row = document.createElement('div');
    row.className = 'demo-guest';
    row.innerHTML = '<input type="email" name="guest" placeholder="guest@agency.in" maxlength="200" value="' + (value || '') + '"><button type="button" data-remove-guest aria-label="Remove guest">×</button>';
    guestsEl.insertBefore(row, guestsEl.querySelector('[data-add-guest]'));
  }

  function open() {
    lastFocus = document.activeElement;
    root.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    monthCursor = todayKey();
    selectedDate = '';
    selectedStart = '';
    whenEl.hidden = true;
    say('');
    showTime();
    renderCal();
    load();
  }
  function close() {
    root.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var openBtn = e.target.closest && e.target.closest('[data-demo-open]');
    if (openBtn) { e.preventDefault(); open(); return; }
    if (e.target.closest && e.target.closest('[data-demo-close]')) { e.preventDefault(); close(); return; }
    if (e.target === root) { close(); return; }
    if (!root.contains(e.target)) return;
    var monthBtn = e.target.closest('[data-month]');
    if (monthBtn && !monthBtn.disabled) {
      var first = monthCursor.slice(0, 8) + '01';
      monthCursor = shift(first, Number(monthBtn.getAttribute('data-month')) > 0 ? 32 : -2);
      monthCursor = monthCursor.slice(0, 8) + '01';
      renderCal();
      return;
    }
    var dateBtn = e.target.closest('[data-date]');
    if (dateBtn && !dateBtn.disabled) {
      selectedDate = dateBtn.getAttribute('data-date');
      selectedStart = '';
      renderCal();
      renderSlots();
      return;
    }
    var slotBtn = e.target.closest('[data-start]');
    if (slotBtn && !slotBtn.disabled) {
      selectedStart = slotBtn.getAttribute('data-start');
      showForm();
      return;
    }
    if (e.target.closest('[data-add-guest]')) { addGuest(''); return; }
    if (e.target.closest('[data-remove-guest]')) { e.target.closest('.demo-guest').remove(); return; }
    if (e.target.closest('[data-back]')) { showTime(); renderCal(); renderSlots(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('is-open')) close();
  });

  var interest = document.getElementById('cf-interest');
  if (interest) interest.addEventListener('change', function () {
    if (interest.value === 'Book a demo') { interest.value = ''; open(); }
  });
  if (location.hash === '#book-demo') open();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var bad = false;
    ['name', 'email', 'city'].forEach(function (key) {
      var field = form.elements[key];
      var ok = field.value.trim().length > 0 && field.checkValidity();
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok) bad = true;
    });
    var mobile = form.elements.mobile.value.replace(/\D/g, '').slice(-10);
    form.elements.mobile.setAttribute('aria-invalid', String(mobile.length !== 10));
    if (mobile.length !== 10) bad = true;
    var guests = [];
    var guestBad = false;
    [].forEach.call(form.querySelectorAll('input[name="guest"]'), function (field) {
      var value = field.value.trim();
      if (!value) return;
      var ok = field.checkValidity();
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok) guestBad = true;
      else if (guests.indexOf(value) === -1 && value.toLowerCase() !== form.elements.email.value.trim().toLowerCase()) guests.push(value);
    });
    if (guestBad) { say('Check the guest email addresses.', 'err'); return; }
    if (!selectedStart) { say('Pick a time first.', 'err'); showTime(); return; }
    if (bad) { say('Please check the highlighted fields.', 'err'); return; }
    var slot = selectedSlot();
    busy = true;
    submitBtn.disabled = true;
    say('Booking your seat…');
    var payload = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      mobile: mobile,
      city: form.elements.city.value.trim(),
      start: selectedStart,
      notes: form.elements.notes.value.trim(),
      guests: guests
    };
    if (form.elements.website.value) payload.website = form.elements.website.value;
    fetch(api('/support/demo-book'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (body) { if (!r.ok) throw new Error(body.message || 'Could not book that time.'); return body; }); })
      .then(function (body) {
        var when = (body && body.label) || (slot ? rangeLabel(slot) : 'your chosen time');
        var extra = guests.length ? ' Your guest will get the same email.' : '';
        showDone('Your GrowEzy demo is booked for ' + when + '. The Google Meet link is on its way to ' + payload.email + '.' + extra);
      })
      .catch(function (err) {
        say(err.message || 'Could not book that time.', 'err');
        showTime();
        load();
      })
      .then(function () { busy = false; submitBtn.disabled = false; });
  });
})();
