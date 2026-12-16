"use client";
import { useRef, useState } from "react";
import { items, bundle } from "./catalog";
import "./sale.css";

const sum = (list: typeof items) => list.reduce((s, i) => s + i.price, 0);
const photo = (id: number) => "/img/sale/" + id + ".webp";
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
  const message = encodeURIComponent(
    "Hi Rohan! I’m interested in " +
      (all
        ? "all " + items.length + " listings in your KL moving sale"
        : chosen.map((i) => i.name).join(", ")) +
      " for RM " +
      total +
      ". Is everything available? When could I collect in KL?",
  );
  return (
    <main>
      <header>
        <h1>Moving sale</h1>
        <span>Kuala Lumpur · Pickup only</span>
      </header>
      <section>
        <button
          onClick={() => {
            setChosen(items);
            cart.current?.showModal();
          }}
        >
          <strong>
            All {items.length} · RM {bundle.toLocaleString("en-MY")}
          </strong>
          <span>Take everything →</span>
        </button>
        <small>
          RM {sum(items).toLocaleString("en-MY")} separately · Save RM{" "}
          {sum(items) - bundle}
        </small>
      </section>
      <div className="grid">
        {items.map((i) => (
          <article key={i.name}>
            <button
              className="view"
              onClick={() => {
                setCurrent(i);
                setFrame(0);
                detail.current?.showModal();
              }}
            >
              <img
                src={photo(i.photos[0]).replace(".webp", "-cover.webp")}
                alt=""
              />
              {i.name}
            </button>
            <div className="row">
              <b>RM {i.price}</b>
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
        <button className="bar" onClick={() => cart.current?.showModal()}>
          {chosen.length} selected · RM {total} <span>Contact me →</span>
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
          <strong>Your selection</strong>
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
        {all && <small>One pickup · Save RM {sum(items) - bundle}</small>}
        <h2>Total RM {total.toLocaleString("en-MY")}</h2>
        {all && (
          <details>
            <summary>Five comparable items new · RM 2,301</summary>
            {items
              .filter((i) =>
                [1052, 1056, 1061, 1063, 1060].includes(i.photos[0]),
              )
              .map((i) => (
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
