type Props = {
  onClose: () => void;
};

export function About({ onClose }: Props) {
  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-labelledby="about-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-kicker">About</div>
        <h2 id="about-title">A sharp cut of the web</h2>
        <p className="dialog-lede">
          USEFUL. is a hand-picked catalog of sites that do one job well. Not an
          algorithm, not a dump of 10,000 “tools.” Someone actually used these.
        </p>
        <div className="about-block">
          <div className="lbl">Saved</div>
          <p>
            Stars live in <strong>this browser</strong>, on this device. Close the
            tab, come back tomorrow. They are still there. They are not an
            account, so they will not follow you to another phone, and they vanish
            if you clear this site’s data.
          </p>
        </div>
        <div className="about-block">
          <div className="lbl">Propose</div>
          <p>
            There is no central inbox in the cloud. A proposal is stored on your
            machine and a share link is copied. Anyone who opens that link adds it
            to <em>their</em> inbox. The curator may later promote one into the
            official cut.
          </p>
        </div>
        <div className="dialog-actions">
          <button type="button" className="dialog-go" onClick={onClose}>
            Back to the catalog
          </button>
        </div>
      </div>
    </div>
  );
}
