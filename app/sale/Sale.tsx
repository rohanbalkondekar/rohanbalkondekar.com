"use client";
import { useRef, useState } from "react";
import {
  items,
  singles,
  sets,
  bundle,
  photo,
  price,
  separate,
  sum,
  retailTotal,
} from "./catalog";
import "./sale.css";

type Item = (typeof items)[number];
function Prices({ item }: { item: Item }) {
  return (
    <span className="prices">
      <span
        title={
          item.estimated ? "Estimated cost to buy new" : "Retail list price"
        }
      >
        {item.estimated ? "Est." : "List"} <s>{price(item.retail)}</s>
      </span>
      <b>{price(item.price)}</b>
    </span>
  );
}

export default function Sale({
  phone,
  telegram,
}: {
  phone: string;
  telegram: string;
}) {
  const [chosen, setChosen] = useState<Item[]>([]);
  const [current, setCurrent] = useState(items[0]);
  const [frame, setFrame] = useState(0);
  const detail = useRef<HTMLDialogElement>(null);
  const cart = useRef<HTMLDialogElement>(null);
  const previous = useRef<Item[] | null>(null);
  function showBundle() {
    if (chosen.length < items.length) previous.current = chosen;
    setChosen(items);
    if (!cart.current?.open) cart.current?.showModal();
  }
  function back() {
    if (previous.current && chosen === items) setChosen(previous.current);
    previous.current = null;
    cart.current?.close();
  }
  const all = chosen.length === items.length;
  const total = all ? bundle : sum(chosen);
  function toggle(i: Item) {
    setChosen((list) =>
      list.includes(i) ? list.filter((x) => x !== i) : [...list, i],
    );
  }
  const selection = all
    ? "the whole KL moving sale bundle"
    : new Intl.ListFormat("en-MY").format(chosen.map((i) => i.name));
  const message = encodeURIComponent(
    "Hi Rohan! I’m interested in " +
      selection +
      " for " +
      price(total) +
      (all || chosen.length === 1
        ? ". Is it still available?"
        : ". Is everything still available?") +
      " When can I pick up in KL?",
  );

  function card(i: Item) {
    const selected = chosen.includes(i);
    return (
      <article key={i.name} data-photo={i.photos[0]}>
        <button
          className="view"
          aria-haspopup="dialog"
          aria-label={i.name}
          aria-description={
            price(i.price) +
            (i.estimated ? ", estimated new price " : ", list price ") +
            price(i.retail)
          }
          onClick={() => {
            setCurrent(i);
            setFrame(0);
            detail.current?.showModal();
          }}
        >
          <span className="stage">
            <img src={photo(i.photos[0])} alt="" />
          </span>
          <span className="name">{i.name}</span>
          <Prices item={i} />
        </button>
        <button
          className="select"
          aria-label={(selected ? "Remove " : "Add ") + i.name}
          aria-pressed={selected}
          onClick={() => toggle(i)}
        >
          {selected ? "✓" : "+"}
        </button>
      </article>
    );
  }
  return (
    <main>
      <header>
        <h1>Moving sale</h1>
        <span>Kuala Lumpur · Pickup only</span>
      </header>
      <section className="offer">
        <button aria-haspopup="dialog" onClick={showBundle}>
          <span>
            <strong>Everything · {price(bundle)}</strong>
            <small>
              <s>{price(separate)}</s> separately · Save{" "}
              {price(separate - bundle)}
            </small>
          </span>
          <span className="action">Take everything →</span>
        </button>
      </section>
      <div className="grid">{singles.map(card)}</div>
      <section className="sets">
        <h2>Kitchen sets</h2>
        <div className="grid">{sets.map(card)}</div>
      </section>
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
        <div className="large" data-photo={current.photos[frame]}>
          <img
            src={photo(current.photos[frame])}
            alt={current.name + " · " + current.views[frame]}
          />
        </div>
        {current.photos.length > 1 && (
          <div className="thumbs" role="group" aria-label="Product photos">
            {current.photos.map((id, index) => (
              <button
                key={id}
                aria-pressed={index === frame}
                aria-label={current.views[index]}
                title={current.views[index]}
                onClick={() => setFrame(index)}
              >
                <img src={photo(id)} alt="" />
              </button>
            ))}
          </div>
        )}
        <Prices item={current} />
        <p>{current.note}</p>
        <a className="ref" href={current.url} target="_blank" rel="noreferrer">
          {sets.includes(current)
            ? "One item in the set"
            : current.estimated
              ? "Price reference"
              : "List price"}{" "}
          · {current.reference} ↗
        </a>
        <button
          className="primary"
          onClick={() => {
            toggle(current);
            detail.current?.close();
          }}
        >
          {chosen.includes(current) ? "Remove" : "Add"} · {price(current.price)}
        </button>
      </dialog>
      <dialog ref={cart} aria-label="Your selection" onCancel={back}>
        <div className="row">
          <strong>
            {all ? "Everything" : "Your selection"} · {chosen.length}
          </strong>
          <button onClick={back}>Back</button>
        </div>
        {!all && total >= bundle && (
          <button className="upgrade" onClick={showBundle}>
            Take everything for {price(bundle)}
            {total > bundle ? " · Save " + price(total - bundle) : ""}
          </button>
        )}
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
                {price(i.price)} ×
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
        <h2>Total {price(total)}</h2>
        {all && (
          <details>
            <summary>Estimated cost new · {price(retailTotal)}</summary>
            {items.map((i) => (
              <a
                className="ref"
                key={i.name}
                href={i.url}
                target="_blank"
                rel="noreferrer"
              >
                {i.name} · {i.estimated ? "Est." : "List"} {price(i.retail)}
                {sets.includes(i) ? " · Sample item" : ""} ↗
              </a>
            ))}
          </details>
        )}
        <div className="links">
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={"https://wa.me/" + phone + "?text=" + message}
          >
            WhatsApp ↗
          </a>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={"https://t.me/" + telegram + "?text=" + message}
          >
            Telegram ↗
          </a>
        </div>
        <button
          className="clear"
          onClick={() => {
            previous.current = null;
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
