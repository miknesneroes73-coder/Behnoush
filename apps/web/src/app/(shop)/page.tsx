import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { MapCard } from '@/components/chrome';
import { getContent, serverGet } from '@/lib/api';
import type { Product, ShopContent } from '@/lib/types';

/** Portada con productos destacados y textos de la tienda. */
export default async function HomePage() {
  const [content, products] = await Promise.all([
    getContent(),
    serverGet<Product[]>('/api/products?locale=es'),
  ]);
  const featured = products.filter((product) => product.featured).slice(0, 6);
  const shown = featured.length > 0 ? featured : products.slice(0, 6);

  return (
    <>
      <section className="hero-banner">
        {content.hero_image ? (
          <img src={content.hero_image} alt={`${content.hero_title} ${content.hero_emphasis}`.trim()} />
        ) : null}
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">{content.hero_kicker}</p>
              <h1>Productos destacados</h1>
            </div>
            <Link className="btn btn-ghost" href="/productos">
              Ver todos
            </Link>
          </div>
          <div className="product-grid">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <Kitchen content={content} />

      <section className="section">
        <div className="wrap teaser">
          <div className="panel">
            <p className="eyebrow">{content.visit_kicker}</p>
            <h2 style={{ fontSize: '2.1rem', marginBottom: '0.8rem' }}>{content.visit_title}</h2>
            <p>{content.visit_body}</p>
            <p>
              <strong>{content.contact_street}</strong>
              <br />
              {content.contact_postal} {content.contact_locality}
              <br />
              {content.contact_region} {content.example_banner ? <span className="tag-ejemplo">ejemplo</span> : null}
            </p>
            <p className="muted">{content.contact_hours}</p>
            <Link className="btn btn-dark" href="/contacto">
              Ver contacto
            </Link>
          </div>
          <MapCard content={content} />
        </div>
      </section>
    </>
  );
}

function Kitchen({ content }: { content: ShopContent }) {
  const steps = [1, 2, 3].map((index) => ({
    title: content[`process_${index}_title`],
    body: content[`process_${index}_body`],
    image: content[`process_${index}_image`],
  }));
  return (
    <section className="section alt" id="cocina">
      <div className="wrap process-grid">
        <div>
          <p className="eyebrow">{content.story_kicker}</p>
          <h2 style={{ fontSize: 'clamp(1.9rem,3vw,2.7rem)', marginBottom: '1rem' }}>{content.story_title}</h2>
          <p className="muted" style={{ marginBottom: '1.8rem' }}>
            {content.story_body}
          </p>
          <div className="process-steps">
            {steps.map((step) => (
              <div className="step" key={step.title}>
                {step.image ? <img src={step.image} alt="" /> : null}
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="process-visual">
          {content.story_image ? <img src={content.story_image} alt={content.window_title} /> : null}
          <div className="glass">
            <h3>{content.window_title}</h3>
            <p className="muted" style={{ margin: 0 }}>
              {content.window_body}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
