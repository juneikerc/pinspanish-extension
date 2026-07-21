import { useEffect, useState } from "react";

import { BrandMark, Wordmark } from "../components/BrandMark";
import { sendBackgroundMessage } from "../messaging/runtime";
import type { VocabularyEntry } from "../types";

type PageState = "loading" | "ready" | "error";

export function sourceUrl(entry: VocabularyEntry): string {
  const url = new URL(entry.videoUrl);
  url.searchParams.set("t", `${Math.max(0, Math.floor(entry.timestamp))}s`);
  return url.toString();
}

export function formatTimestamp(value: number): string {
  const seconds = Math.max(0, Math.floor(value));
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export function VocabularyApp() {
  const [entries, setEntries] = useState<VocabularyEntry[]>([]);
  const [pageState, setPageState] = useState<PageState>("loading");
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    void loadEntries();
  }, []);

  async function loadEntries() {
    try {
      const response = await sendBackgroundMessage({ type: "vocabulary:list" });
      if (response.ok && Array.isArray(response.data)) {
        setEntries(response.data);
        setPageState("ready");
      } else {
        setPageState("error");
      }
    } catch {
      setPageState("error");
    }
  }

  const removeEntry = async (id: string) => {
    try {
      const response = await sendBackgroundMessage({
        type: "vocabulary:delete",
        id,
      });
      if (!response.ok) throw new Error(response.error);
      setEntries((current) => current.filter((entry) => entry.id !== id));
      setFeedback("Removed from Saved Spanish.");
    } catch {
      setFeedback("That item could not be removed right now.");
    }
  };

  const clearAll = async () => {
    try {
      const response = await sendBackgroundMessage({
        type: "vocabulary:clear",
      });
      if (!response.ok) throw new Error(response.error);
      setEntries([]);
      setConfirmClear(false);
      setFeedback("All items were removed from Saved Spanish.");
    } catch {
      setFeedback("Saved Spanish could not be cleared right now.");
    }
  };

  return (
    <div className="page-shell">
      <header className="site-header">
        <a aria-label="PinSpanish home" href="https://pinspanish.org">
          <BrandMark size={36} />
          <Wordmark />
        </a>
        <p>Spanish, saved in context</p>
      </header>

      <main>
        <section className="page-intro" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">Your local vocabulary</p>
            <h1 id="page-title">Saved Spanish</h1>
            <p>
              Revisit the words and phrases you noticed while watching. Each
              item keeps its original subtitle and any English support you chose
              to view.
            </p>
          </div>
          <div
            className="entry-count"
            aria-label={`${entries.length} saved ${entries.length === 1 ? "item" : "items"}`}
          >
            <strong>{entries.length}</strong>
            <span>{entries.length === 1 ? "item" : "items"}</span>
          </div>
        </section>

        <div className="privacy-note">
          <span aria-hidden="true">⌂</span>
          <p>
            <strong>Saved in this browser.</strong> Your vocabulary is stored in
            PinSpanish’s extension-owned database. There is no account or cloud
            sync.
          </p>
        </div>

        {pageState === "loading" && (
          <div className="state-panel" role="status">
            <span className="loader" aria-hidden="true" />
            <h2>Opening your saved Spanish…</h2>
          </div>
        )}

        {pageState === "error" && (
          <div className="state-panel" role="alert">
            <span className="state-mark">×</span>
            <h2>Saved Spanish could not be opened.</h2>
            <p>Reload this page to try again.</p>
            <button type="button" onClick={() => void loadEntries()}>
              Try again
            </button>
          </div>
        )}

        {pageState === "ready" && entries.length === 0 && (
          <div className="state-panel state-panel--empty">
            <span className="empty-pin" aria-hidden="true">
              Ñ
            </span>
            <h2>Your saved Spanish will appear here.</h2>
            <p>
              Save a word or phrase from a Spanish subtitle to revisit it later.
            </p>
            <a href="https://www.youtube.com" rel="noreferrer" target="_blank">
              Open YouTube
            </a>
          </div>
        )}

        {pageState === "ready" && entries.length > 0 && (
          <section className="vocabulary-section" aria-label="Saved items">
            <div className="list-heading">
              <div>
                <h2>Most recently saved</h2>
                <p>Open a source to return near the moment you saved it.</p>
              </div>
              {!confirmClear ? (
                <button
                  className="quiet-button"
                  type="button"
                  onClick={() => setConfirmClear(true)}
                >
                  Clear all
                </button>
              ) : (
                <div
                  className="clear-confirm"
                  role="group"
                  aria-label="Confirm clear all"
                >
                  <span>Remove every saved item?</span>
                  <button type="button" onClick={() => void clearAll()}>
                    Yes, clear all
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)}>
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="vocabulary-list">
              {entries.map((entry) => (
                <article className="vocabulary-card" key={entry.id}>
                  <div className="phrase-pin" aria-hidden="true" />
                  <header>
                    <div>
                      <span className="card-label">Saved Spanish</span>
                      <h3 lang="es">{entry.spanish}</h3>
                      {entry.englishExpression && (
                        <p className="phrase-meaning" lang="en">
                          {entry.englishExpression}
                        </p>
                      )}
                    </div>
                    <button
                      aria-label={`Remove ${entry.spanish}`}
                      className="remove-button"
                      type="button"
                      onClick={() => void removeEntry(entry.id)}
                    >
                      Remove
                    </button>
                  </header>

                  <div
                    className={`context-pair${entry.englishSubtitle ? "" : " context-pair--single"}`}
                  >
                    <div className="context-original">
                      <span>Spanish · original</span>
                      <p lang="es">{entry.spanishSubtitle}</p>
                    </div>
                    {entry.englishSubtitle && (
                      <div className="context-support">
                        <span>English · support</span>
                        <p lang="en">{entry.englishSubtitle}</p>
                      </div>
                    )}
                  </div>

                  <footer>
                    <div>
                      <span className="video-title">{entry.videoTitle}</span>
                      <span>
                        Saved {new Date(entry.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <a href={sourceUrl(entry)} rel="noreferrer" target="_blank">
                      Watch from {formatTimestamp(entry.timestamp)}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </footer>
                </article>
              ))}
            </div>
          </section>
        )}

        <p aria-live="polite" className="page-feedback">
          {feedback}
        </p>
      </main>
    </div>
  );
}
