(() => {
  const form = document.querySelector('.mx-inquiry');
  if (!form) return;
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('[role=status]');
  const dates = form.querySelectorAll('input[type=date]');
  const today = new Date();
  const isoToday = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
  dates.forEach(input => { input.min = isoToday; });
  const conditions = [...form.querySelectorAll('[data-when]')];
  const counts = form.querySelector('[data-counts]');
  const roles = [...form.querySelectorAll('input[name="Services requested"]')];
  const guidance = form.elements.namedItem('Staffing guidance');
  function update() {
    const data = new FormData(form);
    for (const el of conditions) {
      const values = data.getAll(el.dataset.when);
      el.hidden = el.dataset.except ? values.includes(el.dataset.except) : !values.includes(el.dataset.value);
    }
    if (counts) counts.hidden = guidance.checked || !counts.querySelector('[data-when]:not([hidden])');
    for (const el of form.querySelectorAll('[data-when] input')) el.disabled = !!el.closest('[hidden]');
    if (roles.length) {
      roles[0].setCustomValidity(guidance.checked || roles.some(item => item.checked)
        ? '' : 'Choose a service or ask us to recommend staffing.');
    }
    const shoot = form.elements.namedItem('Production date');
    const due = form.elements.namedItem('Delivery deadline');
    if (due) due.min = shoot && !shoot.disabled && shoot.value > isoToday ? shoot.value : isoToday;
    const budget = form.elements.namedItem('Estimated budget (USD)');
    if (budget && form.elements.namedItem('Engagement')) {
      budget.placeholder = data.get('Engagement') === 'Monthly content' ? 'Monthly budget' : 'Project budget';
    }
  }
  const nameInput = form.elements.namedItem('Full name');
  nameInput.addEventListener('input', () => {
    nameInput.setCustomValidity(nameInput.value.trim() ? '' : 'Enter your name.');
  });
  form.addEventListener('change', update);
  form.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  update();
  button.disabled = false;

  // The existing contact handler accepts four fields. Keep the brief readable in Sheets.
  function payload() {
    const answers = new FormData(form);
    const data = new FormData();
    for (const [key, field] of [['name','Full name'], ['email','Email address']]) {
      const value = String(answers.get(field)).trim();
      data.set(key, /^[=+@-]/.test(value) ? "'" + value : value);
      answers.delete(field);
    }
    answers.delete('website');
    const lines = ['Service: ' + form.dataset.service];
    for (const key of new Set(answers.keys())) {
      const values = answers.getAll(key).map(value => value.trim()).filter(Boolean);
      if (values.length) lines.push(key + ': ' + values.join(', '));
    }
    data.set('subject', form.dataset.service);
    data.set('message', lines.join('\n'));
    return data;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || form.elements.namedItem('website').value) return;
    update();
    if (!form.reportValidity()) return;
    const data = payload();
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(form.action, { method: 'POST', body: data, signal: controller.signal });
      if (!response.ok) throw new Error('Request failed');
      const text = await response.text();
      if (/^\s*[\[{]/.test(text)) {
        const result = JSON.parse(text);
        if (result.error || result.success === false || result.ok === false || result.result === 'error') throw new Error('Intake error');
      } else if (/^\s*(?:error|failed|<!doctype|<html)/i.test(text)) throw new Error('Unexpected response');
      form.reset();
      update();
      status.textContent = 'Thank you. Your inquiry has been sent to MIAMIX.';
    } catch (_) {
      status.textContent = 'We couldn’t confirm delivery. Your answers are still here. ';
      const link = document.createElement('a');
      link.textContent = 'Email your brief instead';
      link.href = 'mailto:info@miamix.io?subject=' + encodeURIComponent(data.get('subject')) +
        '&body=' + encodeURIComponent(data.get('name') + ' · ' + data.get('email') + '\n' + data.get('message'));
      status.appendChild(link);
    } finally {
      clearTimeout(timer);
      button.disabled = false;
      button.textContent = 'Submit request';
    }
  });
})();
