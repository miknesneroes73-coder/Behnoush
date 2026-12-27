'use client';

import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { browserApi } from '@/lib/api';
import { t } from '@/lib/i18n';

type Message = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  read: boolean;
  createdAt: string;
};

/** Bandeja de mensajes de contacto. */
export default function MessagesPage() {
  const { csrfToken } = useAdmin();
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState('');

  function load() {
    return browserApi<Message[]>('/api/admin/messages').then(setMessages);
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  async function mark(id: string) {
    await browserApi(`/api/admin/messages/${id}`, { method: 'PATCH', csrf: csrfToken, json: { read: true } });
    await load();
  }

  return (
    <section>
      <h1 className="display" style={{ fontSize: '2.4rem' }}>
        {t('admin.messages')}
      </h1>
      {error ? <div className="error-box">{error}</div> : null}
      {messages.length === 0 ? <p>{t('admin.emptyMessages')}</p> : null}
      {messages.map((message) => (
        <article key={message.id} className="panel card" style={{ marginBottom: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <strong>
              {message.name} · {message.email}
            </strong>
            {!message.read ? <span className="badge badge-warn">{t('admin.unread')}</span> : null}
          </div>
          <p>{message.message}</p>
          <div>{new Date(message.createdAt).toLocaleString('es-ES')}</div>
          {!message.read ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => mark(message.id).catch((reason: Error) => setError(reason.message))}>
              {t('admin.markRead')}
            </Button>
          ) : null}
        </article>
      ))}
    </section>
  );
}
