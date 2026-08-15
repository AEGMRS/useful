import { useState, type FormEvent } from "react";
import { categories, sites, type CategoryId } from "./data/catalog";
import {
  domainFromUrl,
  encodeProposal,
  httpUrl,
  type Proposal,
} from "./storage";

type Props = {
  onClose: () => void;
  onSubmit: (item: Proposal) => void;
};

export function Propose({ onClose, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState<CategoryId>("daily");
  const [does, setDoes] = useState("");
  const [bestFor, setBestFor] = useState("");
  const [by, setBy] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmedUrl = url.trim();
    const href = httpUrl(
      /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`,
    );
    const domain = href ? domainFromUrl(href) : "";
    if (!name.trim()) {
      setError("Give it a name.");
      return;
    }
    if (!href || !domain) {
      setError("That URL doesn’t look like a site.");
      return;
    }
    if (sites.some((site) => site.domain === domain || site.url === href)) {
      setError("Already in the cut.");
      return;
    }
    if (!does.trim()) {
      setError("Say what it actually does.");
      return;
    }
    const item: Proposal = {
      id: `p-${domain}`,
      name: name.trim().slice(0, 80),
      url: href,
      domain,
      category,
      does: does.trim().slice(0, 1200),
      bestFor: (bestFor.trim() || "People who would otherwise never find it.").slice(0, 300),
      by: by.trim().slice(0, 60),
      at: Date.now(),
    };
    onSubmit(item);
    const share = `${location.origin}${location.pathname}#p=${encodeProposal(item)}`;
    void navigator.clipboard.writeText(share).catch(() => {});
  }

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <form
        className="dialog"
        role="dialog"
        aria-labelledby="propose-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <div className="dialog-kicker">Community</div>
        <h2 id="propose-title">Propose a site</h2>
        <p className="dialog-lede">
          If it earns a place in the cut, send it in. It is saved in{" "}
          <strong>this browser only</strong> — not a public database. A share
          link is copied so someone else can add it to their inbox.
        </p>

        <label>
          Site name
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label>
          URL
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            inputMode="url"
          />
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId)}
          >
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          What it does
          <textarea
            rows={3}
            value={does}
            onChange={(e) => setDoes(e.target.value)}
          />
        </label>
        <label>
          Best for
          <input value={bestFor} onChange={(e) => setBestFor(e.target.value)} />
        </label>
        <label>
          Your name <span>(optional)</span>
          <input value={by} onChange={(e) => setBy(e.target.value)} />
        </label>

        {error ? <p className="dialog-error">{error}</p> : null}

        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="dialog-go">
            Send into the inbox
          </button>
        </div>
      </form>
    </div>
  );
}
