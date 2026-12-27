'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { useCart } from '@/components/cart';
import type { ShopContent } from '@/lib/types';

/** Líneas de dirección de contacto, sin huecos vacíos. */
function lines(content: ShopContent) {
  const city = [content.contact_postal, content.contact_locality].filter(Boolean).join(' ');
  return [content.contact_street, city, content.contact_region].filter(Boolean);
}

/** Cabecera de la tienda, con menú desplegable y recuento de la cesta. */
export function SiteHeader({ content }: { content: ShopContent }) {
  const pathname = usePathname();
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = (href: string) => (pathname === href ? 'page' : undefined);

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
    <>
      {content.example_banner ? (
        <div className="mock-banner">{content.example_banner}</div>
      ) : null}
      <header className="site-header">
        <div className="wrap header-inner">
          <Link className="brand" href="/" onClick={() => setOpen(false)}>
            <img src="/brand/logo.jpg" alt={content.shop_name ? `${content.shop_name} ${content.brand_tag || ''}`.trim() : 'Benush'} />
          </Link>
          <div className="nav-menu" ref={rootRef}>
            <button
              ref={buttonRef}
              className="nav-toggle"
              type="button"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={open}
              aria-controls={menuId}
              aria-haspopup="true"
              onClick={() => setOpen((value) => !value)}
            >
              <span className="nav-toggle-icon" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="nav-toggle-label">Menú</span>
            </button>
            <nav id={menuId} className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Principal" aria-hidden={!open}>
              <Link href="/" aria-current={current('/')} onClick={() => setOpen(false)}>
                Inicio
              </Link>
              <Link href="/productos" aria-current={current('/productos')} onClick={() => setOpen(false)}>
                Tienda
              </Link>
              <Link href="/#cocina" onClick={() => setOpen(false)}>
                La casa
              </Link>
              <Link href="/contacto" aria-current={current('/contacto')} onClick={() => setOpen(false)}>
                Contacto
              </Link>
              <Link href="/cuenta" aria-current={current('/cuenta')} onClick={() => setOpen(false)}>
                Cuenta
              </Link>
            </nav>
          </div>
          <Link
            className="cart-link"
            href="/carrito"
            data-cart-ready={ready ? 'true' : 'false'}
            aria-label={`Carrito, ${count} ${count === 1 ? 'artículo' : 'artículos'}`}
            onClick={() => setOpen(false)}
          >
            <svg className="cart-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6.5 8h11l-.8 11.2a1 1 0 0 1-1 .8H8.3a1 1 0 0 1-1-.8L6.5 8z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M9 8V6.8a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="cart-label">Carrito</span>
            <span className="badge">{count}</span>
          </Link>
        </div>
      </header>
      {content.promo_line ? (
        <div className="promo-line">
          <span>{content.promo_line}</span>
          <Link href="/productos">{content.promo_link || 'Compra ahora'}</Link>
          {content.promo_aside ? <span>{content.promo_aside}</span> : null}
        </div>
      ) : null}
    </>
  );
}

/** Pie de la tienda con contacto y textos legales. */
export function SiteFooter({ content }: { content: ShopContent }) {
  const address = lines(content);
  const socials = [
    ['Instagram', content.social_instagram],
    ['Facebook', content.social_facebook],
    ['WhatsApp', content.social_whatsapp],
  ].filter(([, value]) => value);
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <div className="brand" style={{ marginBottom: 12 }}>
            <img src="/mark.svg" alt="" width={42} height={42} />
            <span className="brand-text">
              <span className="brand-name" style={{ color: '#f6f0e6' }}>
                {content.shop_name || 'Benush'}
              </span>
              <span className="brand-tag">{content.footer_tag || 'Hecho a la vista'}</span>
            </span>
          </div>
          <p>{content.footer_blurb}</p>
        </div>
        <div>
          <h4>Tienda</h4>
          <ul>
            <li><Link href="/productos">Productos</Link></li>
            <li><Link href="/carrito">Carrito</Link></li>
            <li><Link href="/pago">Pago</Link></li>
            <li><Link href="/contacto">Contacto</Link></li>
            <li><Link href="/cuenta">Cuenta de cliente</Link></li>
            <li><Link href="/admin/login">Acceso administración</Link></li>
          </ul>
        </div>
        <div>
          <h4>
            Contacto {content.example_banner ? <span className="tag-ejemplo">ejemplo</span> : null}
          </h4>
          <ul>
            {address.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {content.contact_phone ? <li>{content.contact_phone}</li> : null}
            {content.contact_email ? <li>{content.contact_email}</li> : null}
            {socials.map(([label, value]) => (
              <li key={label}>
                {value.startsWith('http') ? (
                  <a href={value} rel="noreferrer">
                    {label}
                  </a>
                ) : (
                  <span>
                    {label}: {value}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Formas de pago</h4>
          <p>Pedidos online con Bizum, transferencia bancaria o tarjeta de crédito.</p>
          <div className="pay-row">
            <span className="pay-pill">Bizum</span>
            <span className="pay-pill">Transferencia</span>
            <span className="pay-pill">Tarjeta</span>
          </div>
        </div>
      </div>
      <div className="wrap legal">
        <span>{content.legal_note}</span>
        <span>{content.photo_credit}</span>
      </div>
    </footer>
  );
}

/** Mapa de contacto, si hay una URL https configurada. */
export function MapCard({ content }: { content: ShopContent }) {
  const embed = safeHttps(content.contact_map_embed);
  const cityLine = [content.contact_street, content.contact_locality].filter(Boolean).join(', ');
  if (embed) {
    return (
      <iframe
        title="Mapa de la tienda"
        src={embed}
        style={{ width: '100%', minHeight: 320, border: 0, borderRadius: 24 }}
      />
    );
  }
  const card = (
    <div className="map-placeholder" role="img" aria-label={cityLine || 'Mapa de la tienda'}>
      <span className="pin" />
      <div className="map-card">
        <strong>{content.shop_name || 'Benush'}</strong>
        {cityLine}
        <br />
        {content.contact_map_url ? <span className="tag-ejemplo">Abrir mapa</span> : <span className="tag-ejemplo">Ubicación de ejemplo</span>}
      </div>
    </div>
  );
  return content.contact_map_url ? (
    <a href={content.contact_map_url} style={{ textDecoration: 'none' }}>
      {card}
    </a>
  ) : (
    card
  );
}

function safeHttps(value: string | undefined) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}
