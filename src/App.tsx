import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  categories,
  categoryById,
  faviconUrl,
  matchesQuery,
  sites,
  type CategoryId,
  type Site,
  type ThemeId,
} from "./data/catalog";
import {
  alsoTryFor,
  insteadOfById,
  stacksFor,
  tagLabels,
  tagsFor,
  type TagId,
} from "./data/relations";
import { About } from "./About";
import { Propose } from "./Propose";
import {
  decodeProposal,
  encodeProposal,
  httpUrl,
  readInbox,
  readSaved,
  writeInbox,
  writeSaved,
  type Proposal,
} from "./storage";

const THEME_KEY = "useful-theme";

type View = "all" | "saved" | "inbox" | CategoryId;

function readTheme(): ThemeId {
  return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "cut";
}

function proposalAsSite(item: Proposal): Site {
  return {
    id: item.id,
    name: item.name,
    url: item.url,
    domain: item.domain,
    category: item.category,
    tagline: item.by ? `Proposed by ${item.by}` : "Community proposal",
    does: item.does,
    bestFor: item.bestFor,
  };
}

function SunIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="currentColor" />
      <path
        d="M8 1.2v1.8M8 13v1.8M1.2 8h1.8M13 8h1.8M3.1 3.1l1.3 1.3M11.6 11.6l1.3 1.3M3.1 12.9l1.3-1.3M11.6 4.4l1.3-1.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M10.2 2.2A6.2 6.2 0 1 0 13.8 11 5.2 5.2 0 0 1 10.2 2.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

function SiteMark({ site, large = false }: { site: Site; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={large ? "detail-mark" : "mark"} aria-hidden="true">
      {failed ? (
        <span className="mono-mark">{site.name.slice(0, 1)}</span>
      ) : (
        <img
          src={faviconUrl(site.domain)}
          alt=""
          width={large ? 52 : 28}
          height={large ? 52 : 28}
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export function App() {
  const [theme, setTheme] = useState<ThemeId>(readTheme);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [tag, setTag] = useState<TagId | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [inbox, setInbox] = useState<Proposal[]>(readInbox);
  const [proposeOpen, setProposeOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const inboxSites = useMemo(() => inbox.map(proposalAsSite), [inbox]);
  const allKnown = useMemo(() => [...sites, ...inboxSites], [inboxSites]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    writeSaved(saved);
  }, [saved]);

  useEffect(() => {
    writeInbox(inbox);
  }, [inbox]);

  useEffect(() => {
    const applyHash = () => {
      const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
      if (raw.startsWith("p=")) {
        const incoming = decodeProposal(raw.slice(2));
        if (incoming) {
          setInbox((current) => {
            if (current.some((item) => item.domain === incoming.domain || item.id === incoming.id)) {
              return current;
            }
            return [incoming, ...current];
          });
          setView("inbox");
          setSelectedId(incoming.id);
          setMobileOpen(true);
        }
        return;
      }
      if (allKnown.some((site) => site.id === raw)) {
        setSelectedId(raw);
        setMobileOpen(true);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [allKnown]);

  const visible = useMemo(() => {
    const pool =
      view === "inbox"
        ? inboxSites
        : view === "saved"
          ? allKnown.filter((site) => saved.includes(site.id))
          : view === "all"
            ? sites
            : sites.filter((site) => site.category === view);

    return pool.filter((site) => {
      const extra = tagsFor(site.id).join(" ");
      if (tag && !tagsFor(site.id).includes(tag)) return false;
      return matchesQuery(site, query, extra);
    });
  }, [view, inboxSites, allKnown, saved, tag, query]);

  const groups = useMemo(() => {
    if (view === "saved") return [{ id: "saved", label: "Saved", items: visible }];
    if (view === "inbox") return [{ id: "inbox", label: "Inbox", items: visible }];
    if (view !== "all") {
      const meta = categoryById[view];
      return [{ id: meta.id, label: meta.label, items: visible }];
    }
    return categories
      .map((meta) => ({
        id: meta.id,
        label: meta.label,
        items: visible.filter((site) => site.category === meta.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [view, visible]);

  useEffect(() => {
    if (visible.length === 0) return;
    if (!visible.some((site) => site.id === selectedId)) {
      setSelectedId(visible[0].id);
    }
  }, [visible, selectedId]);

  const selected = allKnown.find((site) => site.id === selectedId) ?? visible[0] ?? null;
  const selectedPending = Boolean(selected && inbox.some((item) => item.id === selected.id));

  function selectSite(id: string, openMobile = true) {
    setSelectedId(id);
    setMobileOpen(openMobile);
    history.replaceState(null, "", `#${id}`);
  }

  function toggleSave(id: string) {
    const adding = !saved.includes(id);
    setSaved((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [id, ...current],
    );
    if (adding) {
      setJustSaved(id);
      window.setTimeout(() => {
        setJustSaved((current) => (current === id ? null : current));
      }, 450);
    }
  }

  function move(delta: number) {
    if (visible.length === 0) return;
    const index = Math.max(
      0,
      visible.findIndex((site) => site.id === selectedId),
    );
    const next = visible[(index + delta + visible.length) % visible.length];
    selectSite(next.id);
    document.getElementById(`site-${next.id}`)?.scrollIntoView({ block: "nearest" });
  }

  async function copyLink() {
    if (!selected) return;
    const proposal = inbox.find((item) => item.id === selected.id);
    const url = proposal
      ? `${location.origin}${location.pathname}#p=${encodeProposal(proposal)}`
      : `${location.origin}${location.pathname}#${selected.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (event.key === "Escape") {
        if (proposeOpen) {
          setProposeOpen(false);
          return;
        }
        if (aboutOpen) {
          setAboutOpen(false);
          return;
        }
        if (mobileOpen && window.matchMedia("(max-width: 860px)").matches) {
          setMobileOpen(false);
          return;
        }
        if (tag) {
          setTag(null);
          return;
        }
        if (query) setQuery("");
        searchRef.current?.blur();
        return;
      }
      if (typing) return;
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        move(1);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "Enter" && selected) {
        const href = httpUrl(selected.url);
        if (href) window.open(href, "_blank", "noopener,noreferrer");
      } else if (event.key === "s" && selected) {
        toggleSave(selected.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, selected, selectedId, mobileOpen, query, tag, proposeOpen, aboutOpen]);

  const related = selected ? alsoTryFor(selected.id, sites) : [];
  const together = selected ? stacksFor(selected.id) : [];
  const selectedTags = selected ? tagsFor(selected.id) : [];
  const instead = selected ? insteadOfById[selected.id] : undefined;

  return (
    <div className="shell">
      <a className="skip" href="#catalog">
        Skip to catalog
      </a>
      <header className="top">
        <a
          className="brand"
          href="#/"
          onClick={() => {
            setView("all");
            setTag(null);
          }}
        >
          <span className="brand-mark" aria-hidden="true" />
          <span className="wordmark">
            USEFUL<span className="dot">.</span>
          </span>
        </a>
        <div className="search">
          <label className="visually-hidden" htmlFor="q">
            Search the catalog
          </label>
          <input
            id="q"
            ref={searchRef}
            type="search"
            placeholder="Search what a site actually does"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
          />
          <kbd>/</kbd>
        </div>
        <button
          type="button"
          className="about-link"
          onClick={() => setAboutOpen(true)}
        >
          About
        </button>
      </header>

      <div className="rail" role="radiogroup" aria-label="Categories">
        <button
          type="button"
          role="radio"
          aria-checked={view === "all"}
          onClick={() => setView("all")}
        >
          <span className="n">00</span>
          <span className="l">All</span>
        </button>
        {categories.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={view === item.id}
            title={item.hint}
            onClick={() => setView(item.id)}
          >
            <span className="n">{String(index + 1).padStart(2, "0")}</span>
            <span className="l">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="workspace">
        <div className="index">
          <div className="list" id="catalog">
            <div className="list-bar">
              {view === "saved" || view === "inbox" ? (
                <>
                  <span>
                    {view === "saved"
                      ? `${visible.length} saved`
                      : `${visible.length} proposed`}
                  </span>
                  <div className="list-bar-actions">
                    <button
                      type="button"
                      className="list-back"
                      onClick={() => setView("all")}
                    >
                      ← Back to catalog
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span>
                    {visible.length} in this cut
                    {tag ? ` · ${tagLabels[tag]}` : ""}
                  </span>
                  <div className="list-bar-actions">
                    {tag ? (
                      <button type="button" onClick={() => setTag(null)}>
                        Clear tag
                      </button>
                    ) : null}
                    <button type="button" onClick={() => setProposeOpen(true)}>
                      Propose
                    </button>
                  </div>
                </>
              )}
            </div>

            {view === "saved" ? (
              <div className="view-hint">
                You are in <strong>Saved</strong>. These stars stay in this
                browser when you leave. Use ← Back to catalog to exit.
              </div>
            ) : null}
            {view === "inbox" ? (
              <div className="view-hint">
                You are in the <strong>Inbox</strong>. Proposals live on this
                device only, unless you share the copied link. Use ← Back to
                catalog to exit.
              </div>
            ) : null}

            {visible.length === 0 ? (
              <div className="empty">
                <strong>
                  {view === "saved"
                    ? "Nothing saved yet."
                    : view === "inbox"
                      ? "Inbox is empty."
                      : "Nothing in this cut."}
                </strong>
                {view === "saved"
                  ? "Open a site and hit Save on the fiche — or the star on a row."
                  : view === "inbox"
                    ? "Propose a site. It stays on this browser unless you share the link."
                    : "Try another word, or reset the category."}
                {view === "saved" || view === "inbox" ? (
                  <button
                    type="button"
                    className="empty-back"
                    onClick={() => setView("all")}
                  >
                    ← Back to catalog
                  </button>
                ) : null}
              </div>
            ) : (
              groups.map((group) => {
                let n = 0;
                return (
                  <section key={group.id} aria-labelledby={`g-${group.id}`}>
                    <div className="group-label" id={`g-${group.id}`}>
                      {group.label}
                    </div>
                    {group.items.map((site) => {
                      n += 1;
                      const delayIndex = Math.min(n - 1, 14);
                      const isSaved = saved.includes(site.id);
                      return (
                        <div
                          key={site.id}
                          id={`site-${site.id}`}
                          className="row"
                          aria-current={site.id === selected?.id}
                          style={{ "--i": delayIndex } as CSSProperties}
                        >
                          <button
                            type="button"
                            className="row-hit"
                            onClick={() => selectSite(site.id)}
                          >
                            <span className="idx">{String(n).padStart(2, "0")}</span>
                            <SiteMark site={site} />
                            <span className="meta">
                              <span className="name">{site.name}</span>
                              <span className="tag">{site.tagline}</span>
                            </span>
                          </button>
                          <button
                            type="button"
                            className={
                              justSaved === site.id ? "star just-saved" : "star"
                            }
                            aria-pressed={isSaved}
                            aria-label={isSaved ? `Remove ${site.name} from saved` : `Save ${site.name}`}
                            title={isSaved ? "Remove from saved" : "Save this site"}
                            onClick={() => toggleSave(site.id)}
                          >
                            <span className="star-glyph">{isSaved ? "★" : "☆"}</span>
                            {justSaved === site.id ? (
                              <span className="star-sparks" aria-hidden="true">
                                <span />
                                <span />
                                <span />
                                <span />
                                <span />
                                <span />
                              </span>
                            ) : null}
                          </button>
                        </div>
                      );
                    })}
                  </section>
                );
              })
            )}
          </div>
          <div className="index-foot">
          <div className="foot-docks">
          {view !== "saved" ? (
          <button
            type="button"
            className="saved-dock"
            onClick={() => setView("saved")}
          >
            <span>View saved</span>
            <span className="saved-count">{saved.length}</span>
          </button>
          ) : null}
          {view !== "inbox" ? (
          <button
            type="button"
            className="saved-dock"
            onClick={() => setView("inbox")}
          >
            <span>View inbox</span>
            <span className="saved-count">{inbox.length}</span>
          </button>
          ) : null}
          </div>
          <div className="appearance" role="group" aria-label="Appearance">
            <button
              type="button"
              aria-pressed={theme === "cut"}
              onClick={() => setTheme("cut")}
            >
              <SunIcon />
              Light
            </button>
            <button
              type="button"
              aria-pressed={theme === "dark"}
              onClick={() => setTheme("dark")}
            >
              <MoonIcon />
              Dark
            </button>
          </div>
          </div>
        </div>

        <aside
          className="detail"
          aria-label="What this site does"
          data-open={mobileOpen && selected ? "true" : "false"}
        >
          {selected ? (
            <div className="detail-inner" key={selected.id}>
              <div className="kicker">
                <span>
                  {selectedPending ? "Inbox" : categoryById[selected.category].label} ·{" "}
                  {selected.domain}
                </span>
                <span className="kicker-actions">
                  <button type="button" className="ghost" onClick={copyLink}>
                    {copied ? "Copied" : "Copy link"}
                  </button>
                  <button
                    className="detail-close"
                    type="button"
                    onClick={() => setMobileOpen(false)}
                  >
                    Close
                  </button>
                </span>
              </div>
              <h2>{selected.name}</h2>
              <p className="lede">{selected.tagline}</p>
              <SiteMark site={selected} large />
              {selectedTags.length > 0 ? (
                <div className="chips" aria-label="Tags">
                  {selectedTags.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={tag === id ? "chip on" : "chip"}
                      onClick={() => setTag(tag === id ? null : id)}
                    >
                      {tagLabels[id]}
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="block">
                <div className="lbl">What it does</div>
                <p>{selected.does}</p>
              </div>
              <div className="block">
                <div className="lbl">Best for</div>
                <p>{selected.bestFor}</p>
              </div>
              {instead ? (
                <div className="block">
                  <div className="lbl">Instead of</div>
                  <p>{instead}</p>
                </div>
              ) : null}
              {together.map((stack) => (
                <div className="block" key={stack.id}>
                  <div className="lbl">Together · {stack.title}</div>
                  <p>{stack.does}</p>
                  <div className="chips">
                    {stack.siteIds.map((id) => {
                      const site = sites.find((item) => item.id === id);
                      if (!site) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          className="chip"
                          onClick={() => selectSite(id)}
                        >
                          {site.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {related.length > 0 ? (
                <div className="block">
                  <div className="lbl">Also try</div>
                  <div className="chips">
                    {related.map((site) => (
                      <button
                        key={site.id}
                        type="button"
                        className="chip"
                        onClick={() => selectSite(site.id)}
                      >
                        {site.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="detail-actions">
                <a
                  className="visit"
                  href={httpUrl(selected.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit {selected.name} <span className="arrow">→</span>
                </a>
                <button
                  type="button"
                  className={
                    saved.includes(selected.id)
                      ? justSaved === selected.id
                        ? "save on just-saved"
                        : "save on"
                      : "save"
                  }
                  aria-pressed={saved.includes(selected.id)}
                  onClick={() => toggleSave(selected.id)}
                >
                  {saved.includes(selected.id) ? "Remove from saved" : "Save this site"}
                </button>
              </div>
              <p className="hint">
                ↑↓ or J/K · Enter opens · S saves · / search
              </p>
            </div>
          ) : (
            <p className="lede">Pick a site from the index.</p>
          )}
        </aside>
      </div>

      {aboutOpen ? <About onClose={() => setAboutOpen(false)} /> : null}
      {proposeOpen ? (
        <Propose
          onClose={() => setProposeOpen(false)}
          onSubmit={(item) => {
            setInbox((current) => {
              const next = current.filter((entry) => entry.domain !== item.domain);
              return [item, ...next];
            });
            setView("inbox");
            setSelectedId(item.id);
            setMobileOpen(true);
            setProposeOpen(false);
            history.replaceState(null, "", `#${item.id}`);
          }}
        />
      ) : null}
    </div>
  );
}
