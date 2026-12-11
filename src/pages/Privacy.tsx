import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Container } from '../components/layout/Layout';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { tools, toolPath } from '../data/tools';
import { useSeo } from '../lib/seo';
import { brand } from '../config/brand';
import { staticPages } from '../config/pages';

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;
const UPDATED = '10 December 2026';

export default function Privacy() {
  useSeo(staticPages.privacy());
  const remote = tools.filter((t) => t.processing === 'remote');
  return (
    <Container className="pt-6 sm:pt-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />
      <article className="mt-6 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-faint">Last updated {UPDATED}</p>
        <p className="mt-6 leading-relaxed text-muted">
          This policy explains what happens to your data when you use {brand.name}. In short: most tools work entirely inside your
          browser, you do not need an account, and we do not sell or share your data for advertising.
        </p>

        <Section title="1. Tools that run in your browser">
          <p>
            All PDF, image, text, developer and everyday tools — and the Word Counter — process your files and text locally using
            your browser. Files you select are read into your device’s memory and are <strong>not uploaded</strong> to {brand.name} or to
            any third party. Results are created on your device and are discarded when you close or leave the page. Temporary
            in-browser links to files (object URLs) are released when no longer needed.
          </p>
        </Section>

        <Section title="2. AI writing tools (cloud processing)">
          <p>The following tools need a server to work:</p>
          <ul className="list-disc space-y-1 pl-5">
            {remote.map((t) => (
              <li key={t.id}><Link className="underline underline-offset-2" to={toolPath(t)}>{t.name}</Link></li>
            ))}
          </ul>
          <p>
            When you use one of these tools, the text you submit and the option you selected are sent over an encrypted
            connection to the {brand.name} server, which forwards them to the AI provider configured by the site operator (for example
            OpenAI or Anthropic) to generate the result. {brand.name} does not save your text in a database or log its contents. The AI
            provider processes the request under its own terms and privacy policy and may retain request data for a limited time
            (for example for abuse monitoring). Please do not submit confidential, personal or sensitive information to these tools.
          </p>
        </Section>

        <Section title="3. Data stored in your browser">
          <p>{brand.name} stores a small amount of data in your browser’s local storage so the site remembers your choices:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your theme preference (light, dark or system).</li>
            <li>The tools you marked as favorites.</li>
            <li>The last 10 tools you opened (“Recently used”).</li>
          </ul>
          <p>
            This data never leaves your device and is not sent to us. You can clear recent history from the homepage, remove
            favorites at any time, or delete everything by clearing this site’s data in your browser settings. Generated
            passwords, uploaded files and tool inputs are never stored.
          </p>
        </Section>

                <Section title="4. Cookies, analytics and advertising">
          <p>
            {brand.name} does not use cookies or advertising networks. To understand how the site is used, we use Vercel Web Analytics,
            which counts page views without cookies and without identifying individual visitors. It records the page visited, the
            referring site, and approximate country, browser, operating system and device type. It never receives the files or text you
            use in the tools. Fonts and icons are served from this site.
          </p>
        </Section>

        <Section title="5. Server and hosting logs">
          <p>
            Like any website, the hosting provider that serves {brand.name} may automatically record technical request information such
            as IP address, browser type, requested URL and time, for security and reliability. To prevent abuse, the AI endpoint
            keeps an in-memory count of requests per IP address for at most one day; it is not written to a database or other
            permanent storage.
          </p>
        </Section>

        <Section title="6. Children">
          <p>{brand.name} is a general-purpose utility and does not knowingly collect personal information from anyone.</p>
        </Section>

        <Section title="7. Changes and contact">
          <p>
            If this policy changes, the “Last updated” date above will change too.
            {CONTACT ? (
              <> Questions? Contact <a className="underline underline-offset-2" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</>
            ) : (
              <> If you have questions, please contact the operator of this website.</>
            )}
          </p>
        </Section>
      </article>
    </Container>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-muted [&_strong]:text-fg">{children}</div>
    </section>
  );
}
