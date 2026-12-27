'use client';

import { useEffect, useState } from 'react';
import { MapCard } from '@/components/chrome';
import { browserApi } from '@/lib/api';
import type { ShopContent } from '@/lib/types';

/** Formulario público de contacto. */
export default function ContactPage() {
  const [content, setContent] = useState<ShopContent | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    browserApi<ShopContent>('/api/content?locale=es').then(setContent).catch((reason: Error) => setError(reason.message));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    setOk(false);
    try {
      await browserApi('/api/contact', { method: 'POST', json: form });
      setOk(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo enviar');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">{content?.contact_kicker}</p>
          <h1>{content?.contact_title || 'Contacto y tienda'}</h1>
          <p>{content?.contact_intro}</p>
        </div>
      </section>
      <section className="wrap contact-grid">
        <div>
          <div className="panel" style={{ marginBottom: '1.2rem' }}>
            <h2 style={{ fontSize: '1.6rem', marginBottom: '0.8rem' }}>Dónde estamos</h2>
            <p>
              <strong>{content?.shop_name}</strong>
              <br />
              {content?.contact_street}
              <br />
              {content?.contact_postal} {content?.contact_locality}
              <br />
              {content?.contact_region} {content?.example_banner ? <span className="tag-ejemplo">ejemplo</span> : null}
            </p>
            <p>
              Teléfono: {content?.contact_phone}
              <br />
              Correo: {content?.contact_email}
            </p>
            <h3 style={{ fontSize: '1.2rem', margin: '1rem 0 0.4rem' }}>Horario</h3>
            <ul className="hours">
              <li><span>Lunes</span><span>{content?.hours_monday}</span></li>
              <li><span>Martes a sábado</span><span>{content?.hours_week}</span></li>
              <li><span>Domingo</span><span>{content?.hours_sunday}</span></li>
            </ul>
          </div>
          {content ? <MapCard content={content} /> : null}
        </div>
        <div className="box">
          <h2>Escríbenos</h2>
          <form onSubmit={submit}>
            {error ? <div className="alert">{error}</div> : null}
            {ok ? <div className="alert">Mensaje guardado. Lo verás en el panel de administración.</div> : null}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="c-nombre">Nombre</label>
                <input id="c-nombre" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="c-email">Correo</label>
                <input id="c-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="c-asunto">Asunto</label>
                <input id="c-asunto" value={form.subject} placeholder="Encargo, horario, alergias…" onChange={(event) => setForm({ ...form, subject: event.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="c-msg">Mensaje</label>
                <textarea id="c-msg" required rows={6} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
              </div>
            </div>
            <button className="btn btn-dark" type="submit" disabled={pending} style={{ marginTop: '0.8rem' }}>
              {pending ? 'Enviando…' : 'Enviar mensaje'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
