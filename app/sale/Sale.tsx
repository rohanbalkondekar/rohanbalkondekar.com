"use client";
import { useRef, useState } from "react";
import { items, bundle, cover, photo } from "./catalog";
import "./sale.css";

const sum = (list: typeof items) => list.reduce((s, i) => s + i.price, 0);

const price = (amount: number) => "RM " + amount.toLocaleString("en-MY");
const retailItems = items.filter((i) => i.retail);
const retailTotal = retailItems.reduce(
  (total, i) => total + (i.retail ?? 0),
  0,
);
const separate = sum(items);

export default function Sale({
  phone,
  telegram,
}: {
  phone: string;
  telegram: string;
}) {
  const [chosen, setChosen] = useState<typeof items>([]);
  const [current, setCurrent] = useState(items[0]);
  const [frame, setFrame] = useState(0);
  const detail = useRef<HTMLDialogElement>(null);
  const cart = useRef<HTMLDialogElement>(null);
  const all = chosen.length === items.length;
  const total = all ? bundle : sum(chosen);
  function toggle(i: typeof current) {
    setChosen(
      chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i],
    );
  }
  const selection = all
    ? "all " + items.length + " listings in your KL moving sale"
    : new Intl.ListFormat("en-MY").format(chosen.map((i) => i.name));
  const message = encodeURIComponent(
    "Hi Rohan! I’m interested in " +
      selection +
      " for " +
      price(total) +
      (chosen.length === 1
        ? ". Is it still available?"
        : ". Is everything still available?") +
      " When can I pick up in KL?",
  );
  return (
    <main>
      <header>
        <h1>Moving sale</h1>
        <span>Kuala Lumpur · Pickup only</span>
      </header>
      <section>
        <button
          aria-haspopup="dialog"
          onClick={() => {
            setChosen(items);
            cart.current?.showModal();
          }}
        >
          <strong>
            All {items.length} · {price(bundle)}
          </strong>
          <span>Take everything →</span>
        </button>
        <small>
          <s>{price(separate)}</s> separately · Save RM {separate - bundle}
        </small>
      </section>
      <div className="grid">
        {items.map((i) => (
          <article key={i.name} data-photo={i.photos[0]}>
            <button
              className="view"
              aria-haspopup="dialog"
              onClick={() => {
                setCurrent(i);
                setFrame(0);
                detail.current?.showModal();
              }}
            >
              <img src={cover(i.photos[0])} alt="" />
              {i.name}
            </button>
            <div className="row">
              <span className="prices">
                {i.retail && (
                  <a
                    href={i.url}
                    target="_blank"
                    rel="noreferrer"
                    title={i.reference}
                    aria-label={i.name + ", " + i.reference}
                  >
                    List <s>{price(i.retail)}</s>
                  </a>
                )}
                <b>{price(i.price)}</b>
              </span>
              <button
                aria-label={(chosen.includes(i) ? "Remove " : "Add ") + i.name}
                aria-pressed={chosen.includes(i)}
                onClick={() => toggle(i)}
              >
                {chosen.includes(i) ? "✓" : "+"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!!chosen.length && (
        <button
          className="bar"
          aria-haspopup="dialog"
          onClick={() => cart.current?.showModal()}
        >
          {chosen.length} selected · {price(total)}{" "}
          <span>Review & contact →</span>
        </button>
      )}
      <dialog ref={detail} aria-label={current.name}>
        <div className="row">
          <strong>{current.name}</strong>
          <button onClick={() => detail.current?.close()}>Close</button>
        </div>
        <img
          className="large"
          src={photo(current.photos[frame])}
          alt={current.name}
        />
        {current.photos.length > 1 && (
          <button onClick={() => setFrame((frame + 1) % current.photos.length)}>
            Photo {frame + 1} of {current.photos.length} · Next →
          </button>
        )}
        <p>{current.note}</p>
        {current.url && (
          <a
            className="ref"
            href={current.url}
            target="_blank"
            rel="noreferrer"
          >
            {current.reference} ↗
          </a>
        )}
        <button
          onClick={() => {
            toggle(current);
            detail.current?.close();
          }}
        >
          {chosen.includes(current) ? "Remove" : "Add"} · RM {current.price}
        </button>
      </dialog>
      <dialog ref={cart} aria-label="Your selection">
        <div className="row">
          <strong>Your selection · {chosen.length}</strong>
          <button onClick={() => cart.current?.close()}>Back</button>
        </div>
        <div className="list">
          {chosen.map((i) => (
            <div className="row" key={i.name}>
              {i.name}
              <button
                aria-label={"Remove " + i.name}
                onClick={() => {
                  toggle(i);
                  if (chosen.length === 1) cart.current?.close();
                }}
              >
                RM {i.price} ×
              </button>
            </div>
          ))}
        </div>
        {all && (
          <small>
            <s>{price(separate)}</s> separately · Save{" "}
            {price(separate - bundle)}
          </small>
        )}
        {!all && total >= bundle && (
          <button className="upgrade" onClick={() => setChosen(items)}>
            Take all {items.length} for {price(bundle)}
            {total > bundle ? " · Save RM " + (total - bundle) : ""}
          </button>
        )}
        <h2>Total {price(total)}</h2>
        {all && (
          <details>
            <summary>
              Retail for {retailItems.length} items · {price(retailTotal)}
            </summary>
            {retailItems.map((i) => (
              <a
                className="ref"
                key={i.name}
                href={i.url}
                target="_blank"
                rel="noreferrer"
              >
                {i.name} · {i.reference} ↗
              </a>
            ))}
          </details>
        )}

        <div className="links">
          <a href={"https://wa.me/" + phone + "?text=" + message}>WhatsApp ↗</a>
          <a href={"https://t.me/" + telegram + "?text=" + message}>
            Telegram ↗
          </a>
        </div>
        <button
          onClick={() => {
            setChosen([]);
            cart.current?.close();
          }}
        >
          Clear selection
        </button>
      </dialog>
      <footer>
        <img src="/img/sale/mark.svg" width="26" alt="" />
        Rohan Balkondekar
      </footer>
    </main>
  );
}
