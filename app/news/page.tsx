"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Calendar, Newspaper, X } from "lucide-react";
import gsap from "gsap";
import { PublicHeader } from "../components/PublicHeader";
import { PublicFooter } from "../components/PublicFooter";
import { db } from "../db";
import {
  dummyNews,
  type NewsArticle,
  type NewsCategory,
} from "../news-data";

const categories: Array<"All" | NewsCategory> = [
  "All",
  "Tournament",
  "Match Report",
  "Knockout Watch",
  "Squads",
  "Announcement",
];

function formatNewsDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Season 01";
  }
}

export default function NewsPage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [articles, setArticles] = useState<NewsArticle[]>(dummyNews);
  const [usingDemo, setUsingDemo] = useState(true);
  const [loading, setLoading] = useState(Boolean(db));
  const [activeCategory, setActiveCategory] = useState<"All" | NewsCategory>("All");
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  useEffect(() => {
    let active = true;
    async function loadNews() {
      if (!db) {
        setLoading(false);
        return;
      }
      const { data, error } = await db
        .from("news")
        .select("id,title,category,summary,body,image_url,featured,created_at")
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (!active) return;
      if (!error && data && data.length > 0) {
        setArticles(data as NewsArticle[]);
        setUsingDemo(false);
      } else {
        setArticles(dummyNews);
        setUsingDemo(true);
      }
      setLoading(false);
    }
    void loadNews();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!pageRef.current) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".sub-hero-stagger, .news-hero-card, .news-card", {
        y: 18,
        opacity: 0.01,
        duration: 0.55,
        stagger: 0.07,
        ease: "power3.out",
        immediateRender: false,
        clearProps: "transform,opacity",
      });
    }, pageRef);
    return () => media.revert();
  }, [activeCategory, loading]);

  const filtered =
    activeCategory === "All"
      ? articles
      : articles.filter((a) => a.category === activeCategory);

  const lead = filtered.find((a) => a.featured) ?? filtered[0] ?? null;
  const rest = lead ? filtered.filter((a) => a.id !== lead.id) : [];

  return (
    <div ref={pageRef}>
      <PublicHeader />
      <main className="shell page-main">
        <section className="sub-hero-banner">
          <div className="page-head">
            <div>
              <div className="kicker sub-hero-stagger">
                <Newspaper size={15} /> OFFICIAL DISPATCHES · SEASON 01
              </div>
              <h1 className="sub-hero-stagger">Tournament News</h1>
              <p className="page-sub sub-hero-stagger">
                Match reports, knockout updates, and official club bulletins from Dream League Soccor.
              </p>
            </div>
          </div>
        </section>

        {usingDemo && (
          <p className="demo-notice">
            Showing Season 1 editorial dispatches · Organizer-published stories appear here automatically.
          </p>
        )}

        <div className="news-filter-bar" role="tablist" aria-label="News categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              className={
                activeCategory === cat
                  ? "button primary compact-btn"
                  : "button secondary compact-btn"
              }
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="panel-card">Loading tournament news…</div>
        ) : filtered.length === 0 ? (
          <div className="panel-card">No stories in this category yet.</div>
        ) : (
          <>
            {/* Featured FIFA-style Lead Story */}
            {lead && (
              <article
                className="news-hero-card"
                onClick={() => setSelectedArticle(lead)}
              >
                <div className="news-hero-media">
                  <img
                    src={lead.image_url || "/arena.webp"}
                    alt={lead.title}
                  />
                  <span className="news-cat-badge">{lead.category}</span>
                </div>
                <div className="news-hero-body">
                  <div className="news-meta-line">
                    <span className="kicker">FEATURED STORY</span>
                    <time>
                      <Calendar size={13} /> {formatNewsDate(lead.created_at)}
                    </time>
                  </div>
                  <h2>{lead.title}</h2>
                  <p className="muted-copy">{lead.summary}</p>
                  <button
                    type="button"
                    className="button primary compact-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedArticle(lead);
                    }}
                  >
                    Read Full Report <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            )}

            {/* Editorial News Grid */}
            {rest.length > 0 && (
              <div className="news-grid">
                {rest.map((item) => (
                  <article
                    key={item.id}
                    className="news-card"
                    onClick={() => setSelectedArticle(item)}
                  >
                    <div className="news-card-media">
                      <img
                        src={item.image_url || "/arena.webp"}
                        alt={item.title}
                      />
                      <span className="news-cat-badge">{item.category}</span>
                    </div>
                    <div className="news-card-body">
                      <time className="news-date">
                        <Calendar size={12} /> {formatNewsDate(item.created_at)}
                      </time>
                      <h3>{item.title}</h3>
                      <p className="muted-copy">{item.summary}</p>
                      <button
                        type="button"
                        className="inline-link news-read-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedArticle(item);
                        }}
                      >
                        Read Story <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Full Article Reader Modal */}
      {selectedArticle && (
        <div
          className="news-reader-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedArticle.title}
          onClick={() => setSelectedArticle(null)}
        >
          <article
            className="news-reader-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="news-reader-head">
              <span className="news-cat-badge">{selectedArticle.category}</span>
              <button
                type="button"
                className="menu"
                onClick={() => setSelectedArticle(null)}
                aria-label="Close article"
              >
                <X size={18} />
              </button>
            </div>
            <div className="news-reader-img">
              <img
                src={selectedArticle.image_url || "/arena.webp"}
                alt={selectedArticle.title}
              />
            </div>
            <div className="news-reader-content">
              <time className="news-date">
                <Calendar size={13} /> {formatNewsDate(selectedArticle.created_at)}
              </time>
              <h2>{selectedArticle.title}</h2>
              <p className="news-reader-lead">{selectedArticle.summary}</p>
              <div className="news-reader-body">
                {selectedArticle.body.split("\n\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </div>
          </article>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}
