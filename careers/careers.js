(function () {
  'use strict';
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbweMpLuSBreHxRNIlCp80AZF7F4MhLuY3TlbeHl97VKpGa67G_f6gCX3e-BMWigrTF5mQ/exec';
  var MAX_BYTES = 5 * 1024 * 1024;

  var COPY = {
    '': {
      blurb: '',
      role: 'In your own words',
      why: 'Do you want to defend the country and save lives? Does building a fully autonomous turret sound like the best job you could have?',
      brag: 'Brag about yourself. What have you built, run or won that you still tell people about?'
    },
    manufacturing: {
      blurb: 'You turn drawings into hardware that works in the field.',
      role: 'CNC machinist, welder, assembler',
      why: 'Do you want your hands on hardware that defends the country and saves lives? Does watching a fully autonomous turret you built take its first shot sound like a good day at work?',
      brag: 'Brag about yourself. Have you built a car in your garage? Welded a chassis, rebuilt an engine, held a tolerance everyone said was impossible? Do you look up from the machine and realize 12 hours went by?'
    },
    engineering: {
      blurb: 'You design it, build it, break it in the field, then make it better.',
      role: 'Controls, perception, mechanical',
      why: 'Do you want to defend the country and save lives? Is a fully autonomous turret the kind of problem you would work on for fun?',
      brag: 'Brag about yourself. Have you designed and built a car in your garage? What about a jet engine? Do you work 12 hour days because you got lost in the sauce?'
    },
    operations: {
      blurb: 'You keep people, parts and plans moving so the team can build.',
      role: 'Recruiting, people ops, supply chain',
      why: 'Do you want to build the team that defends the country and saves lives? Does getting the right people and parts in place for a fully autonomous turret sound like your kind of chaos?',
      brag: 'Brag about yourself. Have you hired a team from scratch? Tracked down the part nobody could find? Turned a mess into a system people actually use? Are you the one everybody calls when things go sideways?'
    },
    sales: {
      blurb: 'You get our hardware in front of the people who need it, at home and abroad.',
      role: 'Government sales, marketing',
      why: 'Do you want to put lifesaving hardware in the hands of the people defending us and our allies? Is a fully autonomous turret something you would be proud to pitch?',
      brag: 'Brag about yourself. Have you closed a government deal everyone else gave up on? Sold overseas? Made a campaign people could not stop sharing? Do you know who to call, and do they pick up?'
    }
  };

  var form = document.getElementById('careers-form');
  var button = document.getElementById('submit');
  var status = document.getElementById('form-status');
  var done = document.getElementById('careers-done');
  var started = Date.now();
  var f = {};
  ['org', 'role', 'name', 'email', 'why', 'brag', 'resume', 'company_url'].forEach(function (id) {
    f[id] = document.getElementById(id);
  });
  document.getElementById('year').textContent = new Date().getFullYear();

  function applyCopy() {
    var copy = COPY[f.org.value] || COPY[''];
    document.querySelectorAll('[data-copy]').forEach(function (el) {
      el.textContent = copy[el.getAttribute('data-copy')];
    });
    f.role.placeholder = copy.role;
  }
  f.org.addEventListener('change', applyCopy);
  applyCopy();

  function setError(id, message) {
    document.getElementById(id + '-error').textContent = message || '';
    if (message) f[id].setAttribute('aria-invalid', 'true');
    else f[id].removeAttribute('aria-invalid');
  }

  function check(id) {
    var value = f[id].value.trim();
    if (id === 'resume') {
      var file = f.resume.files[0];
      if (!file) return 'Attach your resume as a PDF.';
      if (!/\.pdf$/i.test(file.name)) return 'That file is not a PDF. Save your resume as a PDF and try again.';
      if (file.size > MAX_BYTES) return 'That file is over 5 MB. Attach a smaller PDF.';
      return '';
    }
    if (id === 'email') {
      return /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(value) ? '' : 'Enter an email address we can reply to.';
    }
    if (value) return '';
    return {
      org: 'Choose a team.',
      role: 'Tell us what job you want to do.',
      name: 'Enter your name.',
      why: 'Write a sentence or two about why.',
      brag: 'Write a sentence or two about what you bring.'
    }[id];
  }

  var ORDER = ['org', 'role', 'name', 'email', 'why', 'brag', 'resume'];
  ORDER.forEach(function (id) {
    f[id].addEventListener(id === 'org' || id === 'resume' ? 'change' : 'input', function () {
      if (f[id].hasAttribute('aria-invalid')) setError(id, check(id));
    });
  });

  function readBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).split(',')[1] || ''); };
      reader.onerror = function () { reject(new Error('read')); };
      reader.readAsDataURL(file);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (button.disabled) return;
    status.textContent = '';
    var firstBad = null;
    ORDER.forEach(function (id) {
      var message = check(id);
      setError(id, message);
      if (message && !firstBad) firstBad = f[id];
    });
    if (firstBad) { firstBad.focus(); return; }

    button.disabled = true;
    button.textContent = 'Sending…';
    readBase64(f.resume.files[0]).then(function (pdf) {
      // text/plain keeps this a simple request, which Apps Script requires (no preflight support).
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          org: f.org.value,
          role: f.role.value.trim(),
          name: f.name.value.trim(),
          email: f.email.value.trim(),
          why: f.why.value.trim(),
          brag: f.brag.value.trim(),
          company_url: f.company_url.value,
          elapsed: Date.now() - started,
          resume: pdf
        })
      });
    }).then(function (res) { return res.json(); }).then(function (out) {
      if (out.ok) {
        form.hidden = true;
        done.hidden = false;
        done.focus();
        return;
      }
      if (out.field && f[out.field]) {
        setError(out.field, out.error);
        f[out.field].focus();
      } else {
        status.textContent = out.error;
      }
    }).catch(function () {
      status.textContent = 'Your application did not send. Try again, or email your resume to contact@therondefense.com.';
    }).then(function () {
      button.disabled = false;
      button.textContent = 'Send application';
    });
  });
})();
