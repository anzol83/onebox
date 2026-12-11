import { Link } from 'react-router-dom';
import { Cloud, ShieldCheck, Sparkles, UserX } from 'lucide-react';
import { Container } from '../components/layout/Layout';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { categories } from '../data/categories';
import { tools } from '../data/tools';
import { useSeo } from '../lib/seo';
import { brand } from '../config/brand';
import { staticPages } from '../config/pages';

export default function About() {
  useSeo(staticPages.about());
  const local = tools.filter((t) => t.processing === 'local').length;
  const remote = tools.length - local;
  const principles = [
    { icon: UserX, title: 'No account needed', text: 'Open a tool, finish your task and leave. There is nothing to sign up for.' },
    { icon: ShieldCheck, title: 'Local by default', text: `${local} of ${tools.length} tools run entirely in your browser. Your files are not uploaded.` },
    { icon: Cloud, title: 'Clear about the cloud', text: `The ${remote} AI writing tools send text to an AI provider. Every tool page says how it processes data.` },
    { icon: Sparkles, title: 'Real results only', text: 'No fake output, no fake statistics. If a tool can’t do something well, it tells you.' },
  ];
  return (
    <Container className="pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About' }]} />
      <div className="mt-6 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About {brand.name}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          {brand.name} is a free online toolbox. It brings together {tools.length} focused tools for writing, PDFs, images, text,
          developers and everyday tasks — in one consistent, fast and privacy-conscious place.
        </p>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {principles.map((p) => (
          <li key={p.title} className="card p-5">
            <p.icon className="size-5 text-accent-500" aria-hidden />
            <h2 className="mt-3 font-semibold">{p.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
          </li>
        ))}
      </ul>
      <section className="mt-12 max-w-2xl">
        <h2 className="text-xl font-semibold">What’s inside</h2>
        <ul className="mt-4 space-y-3">
          {categories.map((c) => (
            <li key={c.id} className="flex gap-3 text-sm">
              <c.icon className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden />
              <span>
                <Link to={`/tools/${c.id}`} className="font-medium hover:underline">{c.name}</Link>
                <span className="text-muted"> — {tools.filter((t) => t.category === c.id).map((t) => t.name).join(', ')}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted">
          Read how {brand.name} handles your data in the <Link to="/privacy" className="font-medium text-fg underline underline-offset-2">Privacy Policy</Link>.
        </p>
      </section>
    </Container>
  );
}
