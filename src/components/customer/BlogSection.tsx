import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChefHat } from 'lucide-react';
import { Article } from '../../types';

const ArticleBody: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{2,3})\s+(.+)$/);
    if (heading) {
      const Heading = heading[1].length === 2 ? 'h2' : 'h3';
      blocks.push(
        <Heading key={`heading-${index}`} className="mb-3 mt-8 text-xl font-black text-stone-900">
          {heading[2]}
        </Heading>,
      );
      index += 1;
      continue;
    }

    if (line.startsWith('- ')) {
      const items: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith('- ')) {
        items.push(lines[index].trim().slice(2));
        index += 1;
      }
      blocks.push(
        <ul key={`list-${index}`} className="my-4 list-disc space-y-2 pl-6 text-stone-700">
          {items.map((item, itemIndex) => <li key={`${index}-${itemIndex}`}>{item}</li>)}
        </ul>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !/^#{2,3}\s+/.test(lines[index].trim()) && !lines[index].trim().startsWith('- ')) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="my-4 whitespace-pre-line leading-8 text-stone-700">
        {paragraph.join(' ')}
      </p>,
    );
  }

  return <div>{blocks}</div>;
};

export const BlogSection: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    fetch('/api/articles')
      .then(async (response) => {
        if (!response.ok) throw new Error('Artikel tidak dapat dimuat.');
        setArticles(await response.json());
      })
      .catch((error) => console.error('[Blog] Gagal memuat artikel:', error));
  }, []);

  return (
    <section id="artikel" className="border-b border-stone-200 bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl space-y-3 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            <BookOpen className="h-3.5 w-3.5" /> Artikel & Tips
          </span>
          <h2 className="text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">Cerita, Inspirasi, dan Tips Bakery</h2>
          <p className="text-sm leading-relaxed text-stone-500">Baca artikel terbaru seputar produk, usaha, dan dunia bakery.</p>
        </div>

        {articles.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <article key={article.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                {article.coverImage ? (
                  <img src={article.coverImage} alt={article.title} loading="lazy" className="h-48 w-full object-cover" />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-gradient-to-br from-amber-100 to-stone-200">
                    <ChefHat className="h-12 w-12 text-amber-700/70" />
                  </div>
                )}
                <div className="space-y-3 p-5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {new Date(article.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                  <h3 className="line-clamp-2 text-lg font-black leading-snug text-stone-900">{article.title}</h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-stone-600">{article.excerpt}</p>
                  <a href={`/artikel/${encodeURIComponent(article.slug)}`} className="inline-flex items-center gap-1.5 pt-1 text-sm font-bold text-amber-800 hover:text-amber-600">
                    Baca selengkapnya <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-stone-400">Artikel baru akan hadir di sini.</p>
        )}
      </div>
    </section>
  );
};

interface BlogArticlePageProps {
  slug: string;
}

export const BlogArticlePage: React.FC<BlogArticlePageProps> = ({ slug }) => {
  const [article, setArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`/api/articles/slug/${encodeURIComponent(slug)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Artikel tidak ditemukan atau belum dipublikasikan.');
        const result: Article = await response.json();
        if (active) setArticle(result);
      })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Artikel gagal dimuat.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!article) return;
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = descriptionMeta?.content;
    const description = article.seoDescription || article.excerpt;
    const canonicalUrl = window.location.href;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') || document.createElement('link');
    const createdCanonical = !canonical.isConnected;
    canonical.rel = 'canonical';
    canonical.href = canonicalUrl;
    if (createdCanonical) document.head.appendChild(canonical);

    const ensureMeta = (name: string, value: string) => {
      let meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = value;
      return meta;
    };

    const title = article.seoTitle || article.title;
    document.title = title;
    ensureMeta('description', description);
    const keywordsMeta = ensureMeta('keywords', article.keywords);
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]') || document.createElement('meta');
    const ogDescription = document.querySelector<HTMLMetaElement>('meta[property="og:description"]') || document.createElement('meta');
    ogTitle.setAttribute('property', 'og:title');
    ogTitle.content = title;
    ogDescription.setAttribute('property', 'og:description');
    ogDescription.content = description;
    if (!ogTitle.isConnected) document.head.appendChild(ogTitle);
    if (!ogDescription.isConnected) document.head.appendChild(ogDescription);
    const structuredData = document.createElement('script');
    structuredData.type = 'application/ld+json';
    structuredData.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      image: article.coverImage || undefined,
      datePublished: article.createdAt,
      dateModified: article.updatedAt,
      mainEntityOfPage: canonicalUrl,
    });
    document.head.appendChild(structuredData);

    return () => {
      document.title = previousTitle;
      if (descriptionMeta && previousDescription !== undefined) descriptionMeta.content = previousDescription;
      else document.querySelector('meta[name="description"]')?.remove();
      keywordsMeta.remove();
      if (createdCanonical) canonical.remove();
      structuredData.remove();
      ogTitle.remove();
      ogDescription.remove();
    };
  }, [article]);

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-12">
      <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 bg-stone-900 px-5 py-4 sm:px-8">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-bold text-amber-300 hover:text-amber-200">
            <ArrowLeft className="h-4 w-4" /> Kembali ke website
          </a>
        </div>
        {isLoading ? (
          <div className="p-10 text-center text-sm text-stone-500">Memuat artikel...</div>
        ) : error ? (
          <div className="p-10 text-center">
            <h1 className="text-xl font-black text-stone-900">{error}</h1>
            <a href="/" className="mt-4 inline-block text-sm font-bold text-amber-800 hover:underline">Kembali ke halaman utama</a>
          </div>
        ) : article ? (
          <div>
            {article.coverImage && <img src={article.coverImage} alt={article.title} className="max-h-[420px] w-full object-cover" />}
            <div className="px-5 py-8 sm:px-10 sm:py-12">
              <div className="mb-4 flex items-center gap-2 text-xs font-medium text-stone-500">
                <CalendarDays className="h-4 w-4" />
                {new Date(article.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
              <h1 className="text-3xl font-black leading-tight tracking-tight text-stone-950 sm:text-4xl">{article.title}</h1>
              {article.excerpt && <p className="mt-5 border-l-4 border-amber-400 pl-4 text-lg leading-relaxed text-stone-600">{article.excerpt}</p>}
              <div className="prose mt-8 max-w-none">
                <ArticleBody content={article.content} />
              </div>
              {article.keywords && (
                <div className="mt-10 border-t border-stone-200 pt-5">
                  <span className="mr-2 text-xs font-bold uppercase tracking-wide text-stone-500">Topik:</span>
                  {article.keywords.split(',').map((keyword) => (
                    <span key={keyword} className="mb-1 mr-1 inline-block rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">{keyword.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </article>
    </main>
  );
};
