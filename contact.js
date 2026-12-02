{
  const trigger = document.querySelector('[data-contact-email]');
  const dialog = document.getElementById('contact-dialog');
  const form = document.getElementById('contact-form');
  const editableFields = form.querySelectorAll('.contact-field input, .contact-field textarea');
  const submit = form.querySelector('.contact-form-submit');
  const formError = document.getElementById('contact-form-error');
  const toast = document.getElementById('contact-toast');
  const toastCopy = toast.querySelector('.contact-toast-copy');
  const toastClose = toast.querySelector('.contact-toast-close');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const toastResting = { opacity:1, transform:'translateY(0)' };
  const toastAbove = { opacity:0, transform:'translateY(-14px)' };
  let toastTimer = 0;
  let toastMotion = null;
  let toastAnnouncement = 0;
  let sending = false;

  function restoreToastFocus() {
    if (document.activeElement === toastClose) {
      const focusTarget = dialog.open ? submit : trigger;
      focusTarget.focus({ preventScroll:true });
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    cancelAnimationFrame(toastAnnouncement);
    toastMotion?.cancel();
    toastMotion = null;
    restoreToastFocus();
    toast.hidden = true;
    toast.inert = false;
    toastCopy.textContent = '';
  }

  function dismissToast() {
    if (toast.hidden || toast.inert) return;
    if (reducedMotion.matches) {
      hideToast();
      return;
    }

    clearTimeout(toastTimer);
    restoreToastFocus();
    toast.inert = true;
    const style = getComputedStyle(toast);
    const current = { opacity:style.opacity, transform:style.transform };
    toastMotion?.cancel();
    const exit = toast.animate([current, toastAbove], {
      duration:260, easing:'cubic-bezier(.4,0,.65,1)', fill:'forwards',
    });
    toastMotion = exit;
    exit.onfinish = () => {
      if (toastMotion === exit) hideToast();
    };
  }

  function showToast(state, message) {
    hideToast();
    const host = dialog.open ? dialog : document.body;
    host.append(toast);
    toast.dataset.state = state;
    toast.hidden = false;
    if (!reducedMotion.matches) {
      toastMotion = toast.animate([toastAbove, toastResting], {
        duration:300, easing:'cubic-bezier(.2,.7,.32,1)',
      });
    }
    toastAnnouncement = requestAnimationFrame(() => {
      toastCopy.textContent = message;
    });
    toastTimer = setTimeout(dismissToast, 4000);
  }

  function showFormError(message = '') {
    formError.textContent = message;
    formError.hidden = !message;
  }

  function setSending(active) {
    sending = active;
    for (const field of editableFields) field.readOnly = active;
    submit.disabled = active;
    submit.textContent = active ? 'Sending…' : 'Send message';
    if (active) form.setAttribute('aria-busy', 'true');
    else form.removeAttribute('aria-busy');
  }

  trigger.addEventListener('click', () => {
    hideToast();
    if (!dialog.open) dialog.showModal();
  });
  dialog.querySelector('.contact-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (toast.parentNode === dialog) hideToast();
    trigger.focus({ preventScroll:true });
  });
  toastClose.addEventListener('click', dismissToast);
  form.addEventListener('input', event => event.target.setCustomValidity?.(''));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;

    const fields = form.elements;
    const name = fields.namedItem('name');
    const message = fields.namedItem('message');
    name.setCustomValidity(name.value.trim() ? '' : 'Please enter your name.');
    message.setCustomValidity(message.value.trim() ? '' : 'Please enter your message.');
    if (!form.reportValidity()) return;

    showFormError();
    hideToast();
    setSending(true);
    const controller = new AbortController();
    const requestTimer = setTimeout(() => controller.abort(), 15000);
    let failure = '';

    try {
      const response = await fetch(form.dataset.endpoint, {
        method:'POST',
        headers:{ Accept:'application/json', 'Content-Type':'application/json' },
        body:JSON.stringify({
          name:name.value.trim(),
          email:fields.namedItem('email').value.trim(),
          message:message.value.trim(),
          _honey:fields.namedItem('_honey').value,
          _subject:'New portfolio inquiry',
        }),
        signal:controller.signal,
      });
      const result = await response.json().catch(() => null);
      const providerMessage = typeof result?.message === 'string' ? result.message.trim() : '';
      const accepted = (result?.success === true || result?.success === 'true') &&
        /^the form was submitted successfully\.?$/i.test(providerMessage);
      if (!response.ok || !accepted) {
        failure = response.status === 429
          ? 'Too many attempts. Please wait a little and try again.'
          : /activat|confirm|verif/i.test(providerMessage)
            ? 'Email delivery is being set up. Please try again later.'
            : 'Couldn’t send your message. Please try again.';
      }
    } catch {
      failure = controller.signal.aborted
        ? 'Couldn’t confirm delivery in time. Please try again later.'
        : 'Couldn’t send your message. Check your connection and try again.';
    } finally {
      clearTimeout(requestTimer);
      setSending(false);
    }

    if (failure) {
      showFormError(failure);
      showToast('error', failure);
      return;
    }
    form.reset();
    if (dialog.open) dialog.close();
    showToast('success', 'Message sent. Thank you!');
  });
}
