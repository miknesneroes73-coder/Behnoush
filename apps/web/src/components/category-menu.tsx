'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

/** Menú desplegable de categorías del catálogo. */
export function CategoryMenu({
  categories,
  current,
}: {
  categories: { id: string; slug: string; name: string }[];
  current?: string;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const selected = categories.find((category) => category.slug === current);
  const label = selected?.name || 'Todos';

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="category-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        className="category-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        <span>Categoría: {label}</span>
        <span className="chevron" aria-hidden="true" />
      </button>
      <div id={menuId} className={open ? 'filters is-open' : 'filters'} role="group" aria-label="Filtrar por categoría" aria-hidden={!open}>
        <Link className={!current ? 'filter-btn is-on' : 'filter-btn'} href="/productos" aria-current={!current ? 'page' : undefined} onClick={() => setOpen(false)}>
          Todos
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            className={current === category.slug ? 'filter-btn is-on' : 'filter-btn'}
            href={`/productos?categoria=${category.slug}`}
            aria-current={current === category.slug ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            {category.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
