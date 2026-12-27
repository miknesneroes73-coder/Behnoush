'use client';

import { useEffect, useRef } from 'react';
import { t } from '@/lib/i18n';

/** Envía el formulario firmado de Redsys. */
export default function RedsysRedirectPage() {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('behonush-redsys');
    if (!raw || !formRef.current) return;
    const form = JSON.parse(raw) as { action: string; fields: Record<string, string> };
    formRef.current.action = form.action;
    for (const [name, value] of Object.entries(form.fields)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      formRef.current.appendChild(input);
    }
    formRef.current.submit();
  }, []);

  return (
    <section className="wrap section">
      <p>{t('states.loading')}</p>
      <form ref={formRef} method="POST" />
    </section>
  );
}
