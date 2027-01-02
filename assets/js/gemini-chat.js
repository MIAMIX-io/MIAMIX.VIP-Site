(function () {
    var script = document.currentScript;
    var endpoint = script && script.dataset.endpoint ? script.dataset.endpoint.trim() : '';
    var root = document.querySelector('[data-gemini-chat]');
    if (!root) return;

    var toggle = root.querySelector('.gemini-chat__toggle');
    var panel = root.querySelector('.gemini-chat__panel');
    var close = root.querySelector('.gemini-chat__close');
    var form = root.querySelector('.gemini-chat__form');
    var input = root.querySelector('#gemini-chat-input');
    var send = form.querySelector('button[type="submit"]');
    var log = root.querySelector('.gemini-chat__messages');
    var status = root.querySelector('.gemini-chat__status');
    var history = [];

    function setOpen(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (open) {
            if (!endpoint) status.textContent = 'The assistant is not connected yet. See GEMINI_SETUP.md in the repository.';
            input.focus();
        } else {
            toggle.focus();
        }
    }

    function addMessage(text, kind) {
        var message = document.createElement('p');
        message.className = 'gemini-chat__message gemini-chat__message--' + kind;
        message.textContent = text;
        log.appendChild(message);
        log.scrollTop = log.scrollHeight;
        return message;
    }

    toggle.addEventListener('click', function () { setOpen(panel.hidden); });
    close.addEventListener('click', function () { setOpen(false); });
    send.disabled = !endpoint;

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        var text = input.value.trim();
        if (!endpoint || !text || send.disabled) return;

        history.push({ role: 'user', text: text });
        if (history.length > 8) history.shift();
        addMessage(text, 'user');
        input.value = '';
        send.disabled = true;
        status.textContent = '';
        var pending = addMessage('Thinking...', 'assistant gemini-chat__message--pending');

        var page = document.querySelector('main') || document.body;
        var pageText = (page.innerText || '').trim().slice(0, 4000);
        var path = location.pathname;

        fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: history,
                page: {
                    title: document.title.slice(0, 200),
                    path: path.slice(0, 400),
                    text: pageText
                }
            })
        }).then(function (response) {
            return response.json().catch(function () { return {}; }).then(function (data) {
                if (!response.ok) throw new Error(data.error || 'Gemini could not answer right now.');
                if (!data.answer || typeof data.answer !== 'string') throw new Error('Gemini returned an empty answer. Please try again.');
                return data.answer;
            });
        }).then(function (answer) {
            pending.remove();
            history.push({ role: 'model', text: answer });
            if (history.length > 8) history.shift();
            addMessage(answer, 'assistant');
        }).catch(function (error) {
            pending.remove();
            console.error('MIAMIX Gemini assistant request failed', error);
            status.textContent = error.message || 'Could not reach the assistant. Please try again later.';
        }).then(function () {
            send.disabled = false;
            input.focus();
        });
    });
})();
