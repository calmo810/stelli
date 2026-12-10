import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CHROME_STARS } from "@/components/shared/ChromeStar";
import "@/styles/phoneHero.css";

// The phone home hero. Laptops keep HeroVideo; this only renders below the md
// breakpoint (see Home.jsx). One dark card fills the first screen: the three
// chrome stars as a metal object, a huge "Catch the moment" headline, and the
// main action. Shoot types to tap sit right under it.

// Every phrase reads on from "Need one for".
const PHRASES = [
  "your club's event?",
  "senior pics by the fountain?",
  "LinkedIn headshots?",
  "big/little reveal?",
  "graduation weekend?",
  "date party?",
  "your band's gig?",
];

// Cut at full size from the brand art so they stay crisp on retina phones.
const STARS = [
  { key: "large", src: "/stars/xl/chrome-star-large.webp" },
  { key: "medium", src: "/stars/xl/chrome-star-medium.webp" },
  { key: "small", src: "/stars/xl/chrome-star-small.webp" },
];

const RING_TEXT = "Shoot with Stelli • For creators • ";

// A bento grid: one tall tile, two small, one wide.
const SHOOTS = [
  {
    title: "Grad pics",
    line: "Cap, gown, the fountain",
    to: "/creators?filter=grad",
    star: "large",
    tone: "lime",
    size: "tall",
  },
  {
    title: "Headshots",
    line: "LinkedIn, résumé",
    to: "/creators?filter=headshots",
    star: "medium",
    tone: "violet",
    size: "small",
  },
  {
    title: "Events",
    line: "Formals, club nights",
    to: "/creators?filter=events",
    star: "small",
    tone: "cyan",
    size: "small",
  },
  {
    title: "Take photos?",
    line: "Get booked and paid. Join Stelli",
    to: "/register?role=creator",
    star: "medium",
    tone: "magenta",
    size: "wide",
  },
];

// The word roll tile: how a booking goes, read top to bottom, on a loop.
const STEPS = ["Browse", "Message", "Book", "Show up", "Get your photos"];

const TYPE = 55;
const HOLD = 1900;
const DELETE = 24;
const GAP = 280;
const START = 1400;

// Archivo (expanded) is only used by this hero, so phones load it here and
// laptops never fetch it.
const ARCHIVO =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,800&display=swap";
function useArchivo() {
  useEffect(() => {
    if (document.querySelector(`link[href="${ARCHIVO}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = ARCHIVO;
    document.head.appendChild(link);
  }, []);
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function useTyper(reduced) {
  const [state, setState] = useState({
    index: 0,
    text: "",
    deleting: false,
    started: false,
  });
  useEffect(() => {
    if (reduced) return undefined;
    const target = PHRASES[state.index];
    let delay;
    let next;
    if (!state.deleting && state.text.length < target.length) {
      delay = state.started ? (state.text.length === 0 ? GAP : TYPE) : START;
      next = {
        ...state,
        started: true,
        text: target.slice(0, state.text.length + 1),
      };
    } else if (!state.deleting) {
      delay = HOLD;
      next = { ...state, deleting: true };
    } else if (state.text.length > 0) {
      delay = DELETE;
      next = { ...state, text: state.text.slice(0, -1) };
    } else {
      delay = GAP;
      next = {
        ...state,
        index: (state.index + 1) % PHRASES.length,
        deleting: false,
      };
    }
    const timer = setTimeout(() => setState(next), delay);
    return () => clearTimeout(timer);
  }, [state, reduced]);
  return reduced ? PHRASES[0] : state.text;
}

/** Soft blurred colour blobs that drift very slowly behind a tile. */
function Mesh({ tone }) {
  return (
    <span aria-hidden className={`ph-mesh ph-mesh--${tone}`}>
      <i />
      <i />
      <i />
    </span>
  );
}

export default function PhoneHero() {
  useArchivo();
  const reduced = usePrefersReducedMotion();
  const typed = useTyper(reduced);

  return (
    <section className="ph-hero">
      {/* data-hero: the top bar turns solid once this card scrolls past. */}
      <div data-hero className={`ph-card ${reduced ? "is-still" : ""}`}>
        <span className="ph-grain" aria-hidden />
        <span className="ph-glow" aria-hidden />

        <div className="ph-sculpt" aria-hidden>
          <div className="ph-sculpt__box">
            {STARS.map((star, i) => (
              <span
                key={star.key}
                className={`ph-star ph-star--${star.key}`}
                style={/** @type {React.CSSProperties} */ ({ "--i": i })}
              >
                <span className="ph-star__in">
                  <span className="ph-star__spin">
                    <img
                      src={star.src}
                      alt=""
                      draggable={false}
                      className="ph-star__img"
                    />
                    <span
                      className="ph-star__glint"
                      style={{
                        WebkitMaskImage: `url(${star.src})`,
                        maskImage: `url(${star.src})`,
                      }}
                    />
                  </span>
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="ph-copy">
          <h1 className="ph-title">
            <span className="ph-line">
              <span className="ph-line__in">Catch the</span>
            </span>
            <span className="ph-line ph-line--two">
              <span className="ph-line__in">
                Moment
                <span className="ph-sticker" aria-hidden>
                  Elon only
                </span>
              </span>
            </span>
          </h1>

          <p className="ph-sub">
            Vetted student photographers and filmmakers at Elon.
            <span className="ph-ask">
              Need one for <span className="sr-only">{PHRASES.join(" ")}</span>
              <span aria-hidden className="ph-type">
                {typed}
                {!reduced && <span className="ph-caret" />}
              </span>
            </span>
          </p>

          <div className="ph-actions">
            <Link to="/creators" className="ph-pill">
              <span>Find a creator</span>
              <ArrowRight aria-hidden className="ph-pill__arrow" />
            </Link>
            <Link
              to="/register?role=creator"
              className="ph-ring"
              aria-label="Shoot with Stelli: for creators"
            >
              <svg viewBox="0 0 120 120" className="ph-ring__text" aria-hidden>
                <defs>
                  <path
                    id="ph-ring-path"
                    d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"
                  />
                </defs>
                <text>
                  <textPath href="#ph-ring-path" textLength="289">
                    {RING_TEXT.repeat(2)}
                  </textPath>
                </text>
              </svg>
              <span className="ph-ring__dot">
                <ArrowUpRight aria-hidden />
              </span>
            </Link>
          </div>
        </div>
      </div>

      <div className="ph-roll">
        <p className="ph-roll__label">How it works</p>
        <div className="ph-roll__window" aria-hidden>
          <ul className="ph-roll__list">
            {[...STEPS, ...STEPS].map((step, i) => (
              <li key={i} className={step === "Book" ? "is-em" : undefined}>
                {step}
              </li>
            ))}
          </ul>
        </div>
        <ol className="sr-only">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <span className="ph-roll__sticker">Paid on delivery</span>
      </div>

      <div className="ph-row">
        <h2>Pick a shoot</h2>
        <Link to="/creators">View all</Link>
      </div>
      <nav className="ph-shoots" aria-label="Shoot types">
        {SHOOTS.map((shoot) => (
          <Link
            key={shoot.title}
            to={shoot.to}
            className={`ph-shoot ph-shoot--${shoot.size}`}
          >
            <Mesh tone={shoot.tone} />
            <span className="ph-shoot__icon">
              <img src={CHROME_STARS[shoot.star]} alt="" />
            </span>
            <span className="ph-shoot__text">
              <b>{shoot.title}</b>
              <small>{shoot.line}</small>
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
