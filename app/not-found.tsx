import TopBar from '@/components/TopBar';

export default function NotFound() {
  return (
    <div className="shell">
      <TopBar />
      <section className="hero" style={{ paddingTop: 60 }}>
        <span className="eyebrow">Not found</span>
        <h1>
          This page isn’t part of the <em>collection</em>.
        </h1>
        <p className="lede">
          The hadith you’re looking for may have moved. Head back to the chapters and pick up
          where you left off.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
          <a
            href="/"
            style={{
              padding: '12px 20px',
              borderRadius: 12,
              background: 'var(--accent)',
              color: 'var(--accent-ink)',
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            Back to chapters
          </a>
          <a
            href="/read/1/"
            style={{
              padding: '12px 20px',
              borderRadius: 12,
              border: '1px solid var(--line)',
              background: 'var(--surface)',
              fontSize: 14,
            }}
          >
            Start from the beginning
          </a>
        </div>
      </section>
    </div>
  );
}
