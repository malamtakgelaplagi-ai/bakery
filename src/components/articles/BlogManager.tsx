import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Globe, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { Article } from '../../types';

type ArticleForm = Omit<Article, 'id' | 'createdAt' | 'updatedAt'>;

const emptyArticle: ArticleForm = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  keywords: '',
  seoTitle: '',
  seoDescription: '',
  status: 'draft',
};

const makeSlug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 160);

async function readError(response: Response) {
  const result = await response.json().catch(() => ({}));
  return result.error || 'Terjadi kesalahan saat menyimpan artikel.';
}

export const BlogManager: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [form, setForm] = useState<ArticleForm>(emptyArticle);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [isSeoTitleEdited, setIsSeoTitleEdited] = useState(false);
  const [isSeoDescriptionEdited, setIsSeoDescriptionEdited] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadArticles = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/articles?includeDrafts=true');
      if (!response.ok) throw new Error(await readError(response));
      setArticles(await response.json());
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Artikel gagal dimuat.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadArticles();
  }, []);

  const seoChecks = useMemo(() => {
    const keyword = form.keywords.split(',')[0]?.trim().toLowerCase();
    const body = `${form.title} ${form.slug} ${form.excerpt} ${form.content}`.toLowerCase();
    return [
      form.title.trim().length >= 30 && form.title.length <= 60,
      form.seoDescription.trim().length >= 70 && form.seoDescription.length <= 160,
      Boolean(keyword && body.includes(keyword)),
      form.content.trim().length >= 300,
      form.content.split('\n').some((line) => /^#{2,3}\s+/.test(line)),
    ];
  }, [form]);
  const seoScore = seoChecks.filter(Boolean).length * 20;

  const startNewArticle = () => {
    setEditingId(null);
    setIsSlugEdited(false);
    setIsSeoTitleEdited(false);
    setIsSeoDescriptionEdited(false);
    setForm(emptyArticle);
    setNotice('');
    setError('');
  };

  const editArticle = (article: Article) => {
    setEditingId(article.id);
    setIsSlugEdited(true);
    setIsSeoTitleEdited(Boolean(article.seoTitle));
    setIsSeoDescriptionEdited(Boolean(article.seoDescription));
    setForm({
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      content: article.content,
      coverImage: article.coverImage,
      keywords: article.keywords,
      seoTitle: article.seoTitle,
      seoDescription: article.seoDescription,
      status: article.status,
    });
    setNotice('');
    setError('');
  };

  const updateField = (field: keyof ArticleForm, value: string) => {
    if (field === 'slug') setIsSlugEdited(true);
    if (field === 'seoTitle') setIsSeoTitleEdited(true);
    if (field === 'seoDescription') setIsSeoDescriptionEdited(true);
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'title' && !isSlugEdited) next.slug = makeSlug(value);
      if (field === 'title' && !isSeoTitleEdited) next.seoTitle = value.slice(0, 70);
      if (field === 'excerpt' && !isSeoDescriptionEdited) next.seoDescription = value.slice(0, 180);
      return next;
    });
  };

  const saveArticle = async (status: ArticleForm['status']) => {
    setError('');
    setNotice('');
    const payload: ArticleForm = {
      ...form,
      slug: makeSlug(form.slug),
      seoTitle: form.seoTitle.trim() || form.title.trim(),
      seoDescription: form.seoDescription.trim() || form.excerpt.trim(),
      status,
    };
    if (!payload.title.trim() || !payload.slug || !payload.content.trim()) {
      setError('Isi judul, slug, dan konten artikel terlebih dahulu.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(editingId ? `/api/articles/${editingId}` : '/api/articles', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await readError(response));
      const savedArticle: Article = await response.json();
      setEditingId(savedArticle.id);
      setForm(payload);
      setNotice(status === 'published' ? 'Artikel berhasil dipublikasikan.' : 'Draf artikel berhasil disimpan.');
      await loadArticles();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Artikel gagal disimpan.');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteArticle = async (article: Article) => {
    if (!window.confirm(`Hapus artikel "${article.title}"?`)) return;
    setError('');
    try {
      const response = await fetch(`/api/articles/${article.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(await readError(response));
      if (editingId === article.id) startNewArticle();
      setNotice('Artikel berhasil dihapus.');
      await loadArticles();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Artikel gagal dihapus.');
    }
  };

  const inputClass = 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100';
  const labelClass = 'mb-1.5 block text-xs font-bold text-stone-700';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
            <FileText className="h-4 w-4" /> Konten Website
          </div>
          <h1 className="text-2xl font-black text-stone-900">Artikel & SEO</h1>
          <p className="mt-1 text-sm text-stone-500">Tulis artikel, optimalkan tampilannya di Google, lalu publikasikan ke website.</p>
        </div>
        <button onClick={startNewArticle} className="inline-flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-stone-800">
          <Plus className="h-4 w-4" /> Artikel Baru
        </button>
      </header>

      {(error || notice) && (
        <div className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
          {error ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {error || notice}
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <h2 className="font-bold text-stone-900">{editingId ? 'Edit artikel' : 'Tulis artikel baru'}</h2>
              <p className="mt-1 text-xs text-stone-500">Pisahkan paragraf dengan baris kosong. Gunakan ## untuk subjudul.</p>
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-center">
              <div className="text-lg font-black text-amber-700">{seoScore}</div>
              <div className="text-[10px] font-bold uppercase text-amber-800">Skor SEO</div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="article-title">Judul artikel</label>
              <input id="article-title" className={inputClass} maxLength={120} value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="Contoh: Cara Memulai Usaha Roti dari Rumah" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="article-slug">Slug URL</label>
                <input id="article-slug" className={inputClass} maxLength={160} value={form.slug} onChange={(event) => updateField('slug', event.target.value)} placeholder="cara-memulai-usaha-roti" />
                <p className="mt-1 text-[11px] text-stone-500">URL artikel: /artikel/{form.slug || 'slug-artikel'}</p>
              </div>
              <div>
                <label className={labelClass} htmlFor="article-keywords">Kata kunci (pisahkan dengan koma)</label>
                <input id="article-keywords" className={inputClass} value={form.keywords} onChange={(event) => updateField('keywords', event.target.value)} placeholder="usaha bakery, bisnis roti" />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="article-excerpt">Ringkasan artikel</label>
              <textarea id="article-excerpt" className={inputClass} rows={2} maxLength={300} value={form.excerpt} onChange={(event) => updateField('excerpt', event.target.value)} placeholder="Ringkasan singkat yang menarik untuk daftar artikel." />
              <div className="mt-1 text-right text-[11px] text-stone-400">{form.excerpt.length}/300</div>
            </div>

            <div>
              <label className={labelClass} htmlFor="article-content">Isi artikel</label>
              <textarea id="article-content" className={`${inputClass} min-h-72 resize-y`} maxLength={50000} value={form.content} onChange={(event) => updateField('content', event.target.value)} placeholder={'Tulis isi artikel di sini...\n\n## Subjudul artikel\n\nTulis paragraf berikutnya.'} />
              <div className="mt-1 text-right text-[11px] text-stone-400">{form.content.length.toLocaleString('id-ID')}/50.000 karakter</div>
            </div>

            <div>
              <label className={labelClass} htmlFor="article-cover">URL gambar sampul (opsional)</label>
              <input id="article-cover" className={inputClass} type="url" value={form.coverImage} onChange={(event) => updateField('coverImage', event.target.value)} placeholder="https://contoh.com/gambar-artikel.jpg" />
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-800">
                <Globe className="h-4 w-4 text-amber-700" /> Pratinjau hasil pencarian Google
              </div>
              <label className={labelClass} htmlFor="article-seo-title">SEO title <span className="font-normal text-stone-400">(disarankan 30–60 karakter)</span></label>
              <input id="article-seo-title" className={`${inputClass} mb-3`} maxLength={70} value={form.seoTitle} onChange={(event) => updateField('seoTitle', event.target.value)} placeholder="Judul yang tampil di hasil pencarian" />
              <div className="mb-3 text-right text-[11px] text-stone-400">{form.seoTitle.length}/70</div>
              <label className={labelClass} htmlFor="article-seo-description">Meta description <span className="font-normal text-stone-400">(disarankan 70–160 karakter)</span></label>
              <textarea id="article-seo-description" className={inputClass} rows={2} maxLength={180} value={form.seoDescription} onChange={(event) => updateField('seoDescription', event.target.value)} placeholder="Deskripsi singkat yang menjelaskan manfaat artikel." />
              <div className="mt-1 text-right text-[11px] text-stone-400">{form.seoDescription.length}/180</div>
              <div className="mt-3 rounded-lg bg-white p-3">
                <div className="truncate text-sm font-medium text-blue-800">{form.seoTitle || form.title || 'Judul artikel Anda'}</div>
                <div className="mt-0.5 truncate text-xs text-emerald-800">website-anda.com/artikel/{form.slug || 'slug-artikel'}</div>
                <p className="mt-1 line-clamp-2 text-xs text-stone-600">{form.seoDescription || form.excerpt || 'Deskripsi artikel akan muncul di sini.'}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
              <button disabled={isSaving} onClick={() => void saveArticle('draft')} className="inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50">
                <Save className="h-4 w-4" /> Simpan Draf
              </button>
              <button disabled={isSaving} onClick={() => void saveArticle('published')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-black text-stone-950 hover:bg-amber-400 disabled:opacity-50">
                <Globe className="h-4 w-4" /> {isSaving ? 'Menyimpan...' : 'Publikasikan'}
              </button>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 font-bold text-stone-900">Checklist SEO</h2>
            <ul className="space-y-2.5 text-xs">
              {[
                ['Judul 30–60 karakter', seoChecks[0]],
                ['Meta description 70–160 karakter', seoChecks[1]],
                ['Kata kunci ada pada isi artikel', seoChecks[2]],
                ['Isi artikel minimal 300 karakter', seoChecks[3]],
                ['Gunakan minimal satu subjudul ##', seoChecks[4]],
              ].map(([label, passed]) => (
                <li key={String(label)} className="flex items-start gap-2 text-stone-600">
                  <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${passed ? 'text-emerald-600' : 'text-stone-300'}`} />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-stone-100 pt-3 text-[11px] leading-relaxed text-stone-500">Skor ini adalah panduan dasar, bukan jaminan posisi tertentu di mesin pencari.</p>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-stone-900">Artikel tersimpan</h2>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-600">{articles.length}</span>
            </div>
            {isLoading ? (
              <p className="py-4 text-center text-xs text-stone-500">Memuat artikel...</p>
            ) : articles.length === 0 ? (
              <p className="py-4 text-center text-xs text-stone-500">Belum ada artikel.</p>
            ) : (
              <div className="max-h-[520px] space-y-2 overflow-y-auto">
                {articles.map((article) => (
                  <div key={article.id} className="rounded-lg border border-stone-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="line-clamp-2 text-xs font-bold text-stone-800">{article.title}</div>
                        <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${article.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                          {article.status === 'published' ? 'Dipublikasikan' : 'Draf'}
                        </span>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button aria-label={`Edit ${article.title}`} onClick={() => editArticle(article)} className="rounded p-1.5 text-stone-500 hover:bg-amber-50 hover:text-amber-700"><Pencil className="h-3.5 w-3.5" /></button>
                        <button aria-label={`Hapus ${article.title}`} onClick={() => void deleteArticle(article)} className="rounded p-1.5 text-stone-500 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
