'use client';

import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin-shell';
import { browserApi } from '@/lib/api';

type Field = { key: string; type: 'short' | 'long' | 'image'; label: string; group?: string; value: string };

/** Formulario de textos e imágenes del sitio, filtrado por grupos. */
export function ContentForm({ title, groups }: { title: string; groups: string[] }) {
  const { csrfToken } = useAdmin();
  const [fields, setFields] = useState<Field[]>([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [pending, setPending] = useState(false);

  function pick(list: Field[]) {
    return list.filter((field) => groups.includes(field.group || 'web'));
  }

  useEffect(() => {
    browserApi<{ fields: Field[] }>('/api/admin/content?locale=es')
      .then((result) => setFields(pick(result.fields)))
      .catch((reason: Error) => setError(reason.message));
  }, [groups.join('|')]);

  function update(key: string, value: string) {
    setFields((current) => current.map((field) => (field.key === key ? { ...field, value } : field)));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    setOk('');
    try {
      const values = Object.fromEntries(fields.map((field) => [field.key, field.value]));
      const result = await browserApi<{ fields: Field[] }>('/api/admin/content', {
        method: 'PUT',
        csrf: csrfToken,
        json: { locale: 'es', values },
      });
      setFields(pick(result.fields));
      setOk('Cambios guardados. Ya se ven en la tienda.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo guardar');
    } finally {
      setPending(false);
    }
  }

  async function upload(key: string, file: File) {
    const body = new FormData();
    body.set('file', file);
    const result = await browserApi<{ path: string }>(`/api/admin/content/${key}/image?locale=es`, {
      method: 'POST',
      csrf: csrfToken,
      body,
    });
    update(key, result.path);
  }

  return (
    <form className="box" onSubmit={save}>
      <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>{title}</h1>
      {error ? <div className="alert">{error}</div> : null}
      {ok ? <div className="alert">{ok}</div> : null}
      <div className="form-grid">
        {fields.map((field) => (
          <label className={field.type === 'short' ? 'field' : 'field full'} key={field.key}>
            <span>{field.label}</span>
            {field.type === 'long' ? (
              <textarea value={field.value} onChange={(event) => update(field.key, event.target.value)} />
            ) : field.type === 'image' ? (
              <span>
                {field.value ? <img src={field.value} alt="" style={{ height: 120, width: '100%', objectFit: 'cover', borderRadius: 12 }} /> : null}
                <input value={field.value} onChange={(event) => update(field.key, event.target.value)} />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void upload(field.key, file).catch((reason: Error) => setError(reason.message));
                  }}
                />
              </span>
            ) : (
              <input value={field.value} onChange={(event) => update(field.key, event.target.value)} />
            )}
          </label>
        ))}
      </div>
      <button className="btn btn-gold" type="submit" disabled={pending} style={{ marginTop: '1rem' }}>
        {pending ? 'Guardando…' : 'Guardar'}
      </button>
    </form>
  );
}
