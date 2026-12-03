"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { CheckCircle2, ImagePlus, Newspaper, Trash2 } from "lucide-react";
import { AdminShell } from "../../components/AdminShell";
import { db } from "../../db";
import { useSession } from "../../session";
import {
  dummyNews,
  type NewsArticle,
  type NewsCategory,
} from "../../news-data";

const categoryOptions: NewsCategory[] = [
  "Match Report",
  "Tournament",
  "Knockout Watch",
  "Squads",
  "Announcement",
];

export default function AdminNewsPage() {
  const { hasSupabase } = useSession();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<NewsCategory>("Match Report");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [featured, setFeatured] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [imageUrlInput, setImageUrlInput] = useState<string>("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadArticles() {
    if (!db) {
      setArticles(dummyNews);
      setLoading(false);
      return;
    }
    const { data, error } = await db
      .from("news")
      .select("id,title,category,summary,body,image_url,featured,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      if (error.message.includes("news") || error.code === "42P01") {
        setSchemaMissing(true);
      }
      setArticles([]);
    } else {
      setSchemaMissing(false);
      setArticles((data ?? []) as NewsArticle[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadArticles();
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setImageFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(String(reader.result ?? ""));
      reader.readAsDataURL(file);
    } else {
      setImagePreview("");
    }
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setNotice("");
    setErrorMsg("");

    const trimmedTitle = title.trim();
    const trimmedSummary = summary.trim();
    const trimmedBody = body.trim();
    if (trimmedTitle.length < 3 || trimmedSummary.length < 10 || trimmedBody.length < 10) {
      setErrorMsg("Enter a title, summary (10+ chars), and article content (10+ chars).");
      return;
    }

    setBusy(true);
    try {
      if (!hasSupabase || !db) {
        const localItem: NewsArticle = {
          id: Date.now(),
          title: trimmedTitle,
          category,
          summary: trimmedSummary,
          body: trimmedBody,
          image_url: imagePreview || imageUrlInput.trim() || "/arena.webp",
          featured,
          created_at: new Date().toISOString(),
        };
        setArticles((prev) => [localItem, ...prev]);
        setTitle("");
        setSummary("");
        setBody("");
        setFeatured(false);
        setImageFile(null);
        setImagePreview("");
        setImageUrlInput("");
        setNotice("Demo news article added in this tab.");
        return;
      }

      let finalImageUrl: string | null = imageUrlInput.trim() || null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "webp";
        const filePath = `article-${Date.now()}.${ext}`;
        const { error: uploadError } = await db.storage
          .from("news-images")
          .upload(filePath, imageFile, { upsert: false });

        if (uploadError) {
          setErrorMsg(`Image upload failed: ${uploadError.message}`);
          return;
        }
        const { data: pub } = db.storage
          .from("news-images")
          .getPublicUrl(filePath);
        finalImageUrl = pub.publicUrl;
      }

      const { error } = await db.from("news").insert({
        title: trimmedTitle,
        category,
        summary: trimmedSummary,
        body: trimmedBody,
        image_url: finalImageUrl,
        featured,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      await loadArticles();
      setTitle("");
      setSummary("");
      setBody("");
      setFeatured(false);
      setImageFile(null);
      setImagePreview("");
      setImageUrlInput("");
      setNotice("News article published to Supabase.");
    } catch {
      setErrorMsg("Could not publish news article. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (busy) return;
    if (!window.confirm("Delete this news article?")) return;
    setBusy(true);
    setNotice("");
    setErrorMsg("");
    try {
      if (!hasSupabase || !db) {
        setArticles((prev) => prev.filter((a) => a.id !== id));
        setNotice("Demo article removed.");
        return;
      }
      const { error } = await db.from("news").delete().eq("id", id);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      await loadArticles();
      setNotice("News article deleted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      <div className="page-head">
        <div>
          <div className="kicker">
            <Newspaper size={15} /> EDITORIAL DISPATCHES
          </div>
          <h1>Newsroom</h1>
          <p className="page-sub">
            Upload cover images and publish official tournament news to the public News page.
          </p>
        </div>
      </div>

      {schemaMissing && (
        <p className="alert-banner warning" role="status">
          Run supabase/news.sql in your Supabase SQL Editor to enable live news storage and image uploads.
        </p>
      )}

      <section className="panel-card">
        <h2>Publish Article</h2>
        <form onSubmit={handlePublish}>
          <label>
            Headline
            <input
              type="text"
              maxLength={140}
              placeholder="e.g. Croatia Edge Argentina in Opening Night Thriller"
              value={title}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <label>
            Category
            <select
              value={category}
              disabled={busy}
              onChange={(e) => setCategory(e.target.value as NewsCategory)}
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label>
            Cover Image Upload (Supabase Storage)
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={handleFileChange}
            />
          </label>

          {imagePreview && (
            <div className="news-upload-preview">
              <img src={imagePreview} alt="Cover preview" />
            </div>
          )}

          <label>
            Or Image URL (optional fallback)
            <input
              type="url"
              placeholder="https://... or /arena.webp"
              value={imageUrlInput}
              disabled={busy}
              onChange={(e) => setImageUrlInput(e.target.value)}
            />
          </label>

          <label>
            Short Summary
            <textarea
              rows={2}
              maxLength={320}
              placeholder="1–2 sentence summary shown on the news card"
              value={summary}
              disabled={busy}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </label>

          <label>
            Full Article Content
            <textarea
              rows={6}
              maxLength={4000}
              placeholder="Write the full match report or announcement..."
              value={body}
              disabled={busy}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={featured}
              disabled={busy}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span>Feature as top lead story on News page</span>
          </label>

          {notice && (
            <p className="alert-banner success" role="status">
              <CheckCircle2 size={16} /> {notice}
            </p>
          )}
          {errorMsg && (
            <p className="alert-banner error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" className="button primary" disabled={busy}>
              <ImagePlus size={16} />
              {busy ? "Publishing…" : "Publish News"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel-card">
        <h2>Published Stories ({articles.length})</h2>
        {loading ? (
          <p className="muted-copy">Loading stories…</p>
        ) : articles.length === 0 ? (
          <p className="muted-copy">
            No custom stories published yet. The public News page shows Season 1 sample dispatches until you publish one.
          </p>
        ) : (
          <div className="requests-stack">
            {articles.map((item) => (
              <article key={item.id} className="admin-news-row">
                <div className="admin-news-info">
                  <span className="news-cat-badge">{item.category}</span>
                  <strong>{item.title}</strong>
                  <p className="muted-copy">{item.summary}</p>
                </div>
                <button
                  type="button"
                  className="button secondary compact-btn"
                  disabled={busy}
                  onClick={() => void handleDelete(item.id)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
