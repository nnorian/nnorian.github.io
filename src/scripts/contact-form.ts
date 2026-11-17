// Contact form enhancement (05-spec §2.10). Without this file the form posts natively.
// Never uses innerHTML: messages are set with textContent on pre-rendered elements.

const form = document.querySelector<HTMLFormElement>('[data-contact-form]');

if (form) {
  const msg = (key: string) => form.dataset[key] ?? '';
  const submit = form.querySelector<HTMLButtonElement>('.cform-submit');
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]');
  const idleLabel = submitLabel?.textContent ?? '';
  const okBox = form.querySelector<HTMLElement>('[data-status-ok]');
  const errBox = form.querySelector<HTMLElement>('[data-status-error]');
  const fields = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input[required], textarea[required]',
    ),
  );

  form.noValidate = true; // inline messages replace the browser bubbles

  const show = (box: HTMLElement | null, text: string) => {
    if (!box) return;
    const span = box.querySelector('[data-msg]');
    if (span) span.textContent = text;
    box.hidden = text === '';
  };

  const errorBoxFor = (el: Element) => document.getElementById(`${el.id}-error`);

  const validate = (el: HTMLInputElement | HTMLTextAreaElement) => {
    let text = '';
    if (el.validity.valueMissing || el.value.trim() === '') text = msg('msgRequired');
    else if (el.validity.typeMismatch) text = msg('msgEmail');
    show(errorBoxFor(el), text);
    if (text) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    return text === '';
  };

  fields.forEach((el) =>
    el.addEventListener('blur', () => {
      if (el.hasAttribute('aria-invalid')) validate(el);
    }),
  );

  const setBusy = (busy: boolean) => {
    if (!submit || !submitLabel) return;
    submit.setAttribute('aria-disabled', String(busy));
    submitLabel.textContent = busy ? msg('msgSending') : idleLabel;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit?.getAttribute('aria-disabled') === 'true') return;
    show(okBox, '');
    show(errBox, '');

    const invalid = fields.filter((el) => !validate(el));
    if (invalid.length > 0) {
      invalid[0]?.focus();
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      if (res.status === 429) throw new Error('limit');
      if (!res.ok) throw new Error('network');
      form.reset();
      show(okBox, msg('msgSuccess'));
    } catch (e) {
      show(errBox, (e as Error).message === 'limit' ? msg('msgLimit') : msg('msgNetwork'));
    } finally {
      setBusy(false);
    }
  });
}
