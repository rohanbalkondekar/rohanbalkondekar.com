"use client";
import { useRef, useState } from "react";
import {
  items,
  available,
  type Item,
  type Choice,
  choicesFor,
  everything,
  quote,
  toggleChoices,
  singles,
  sets,
  bundle,
  pickupBy,
  photo,
  phoneLabel,
  price,
  separate,
  sum,
  retailTotal,
} from "./catalog";
import "./sale.css";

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
  const [chosen, setChosen] = useState<Choice[]>([]);
  const [current, setCurrent] = useState(items[0]);
  const [frame, setFrame] = useState(0);
  const detail = useRef<HTMLDialogElement>(null);
  const cart = useRef<HTMLDialogElement>(null);
  const detailTitle = useRef<HTMLElement>(null);
  const previous = useRef<Choice[] | null>(null);
  function showBundle() {
    if (chosen.length < everything.length) previous.current = chosen;
    setChosen(everything);
    if (!cart.current?.open) cart.current?.showModal();
  }
  function back() {
    if (previous.current && chosen === everything) setChosen(previous.current);
    previous.current = null;
    cart.current?.close();
  }
  const { all, total, message } = quote(chosen);
  const whatsapp = "https://wa.me/" + phone + "?text=" + message;
  const group = choicesFor(current);
  const selected = group.filter((part) => chosen.includes(part));
  const complete = selected.length === group.length;
  const partial = selected.length > 0 && !complete;
  const isSet = current.parts.length > 0;
  const comparisons = current.parts.flatMap((part) => part.comparisons ?? []);

  function toggle(group: Choice[]) {
    setChosen((list) => toggleChoices(list, group));
  }

  function card(i: Item) {
    const options = choicesFor(i);
    const count = options.filter((option) => chosen.includes(option)).length;
    const full = count === options.length;
    return (
      <article key={i.name} data-photo={i.photos[0]}>
        <button
          className="view"
          aria-haspopup="dialog"
          aria-label={i.name + (i.sold ? ", sold" : "")}
          disabled={i.sold}
          aria-description={
            price(i.price) +
            (i.estimated ? ", estimated new price " : ", list price ") +
            price(i.retail)
          }
          onClick={() => {
            setCurrent(i);
            setFrame(0);
            detail.current?.showModal();
            detailTitle.current?.focus();
          }}
        >
          <span className="stage">
            <img src={photo(i.photos[0])} alt="" />
            {i.sold && <span className="sold">Sold</span>}
          </span>
          <span className="name">{i.name}</span>
          <Prices item={i} />
        </button>
        {!i.sold && (
          <button
            className="select"
            aria-label={
              (full ? "Remove " : count ? "Complete " : "Add ") + i.name
            }
            aria-pressed={full || (count ? "mixed" : false)}
            onClick={() => toggle(options)}
          >
            {full ? "✓" : count ? count + "/" + options.length : "+"}
          </button>
        )}
      </article>
    );
  }
  return (
    <main>
      <header>
        <h1>Moving sale</h1>
        <span>Kuala Lumpur · Pickup only, by {pickupBy}</span>
      </header>
      {bundle !== null && (
        <section className="offer">
          <button aria-haspopup="dialog" onClick={showBundle}>
            <span>
              <strong>All available items · {price(bundle)}</strong>
              <small>
                <s>{price(separate)}</s> separately · Save{" "}
                {price(separate - bundle)}
              </small>
            </span>
            <span className="action">Take all →</span>
          </button>
        </section>
      )}
      <div className="grid">{singles.map(card)}</div>
      <section className="sets">
        <div className="row">
          <h2>Sets</h2>
          <small>Also sold individually</small>
        </div>
        <div className="grid">{sets.map(card)}</div>
      </section>
      {chosen.length ? (
        <button
          className="bar"
          aria-haspopup="dialog"
          onClick={() => cart.current?.showModal()}
        >
          {chosen.length} selected · {price(total)}{" "}
          <span>Review & contact →</span>
        </button>
      ) : (
        <a
          className="bar"
          target="_blank"
          rel="noopener noreferrer"
          href={whatsapp}
        >
          WhatsApp me <span>{phoneLabel(phone)} ↗</span>
        </a>
      )}
      <dialog
        ref={detail}
        aria-label={current.name}
        className={isSet ? "set-detail" : undefined}
      >
        <div className="row">
          <strong tabIndex={-1} ref={detailTitle}>
            {current.name}
          </strong>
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
        {isSet ? (
          <div
            className="breakdown"
            role="group"
            aria-label="Select individual items"
          >
            <div className="part-labels">
              <span>Pick individually</span>
              <span>Est. new</span>
              <span>Sale</span>
            </div>
            {current.parts.map((part) => {
              if (part.sold)
                return (
                  <div className="part" key={part.name}>
                    <span>{part.name}</span>
                    <span className="sold">Sold</span>
                  </div>
                );
              const picked = chosen.includes(part);
              return (
                <button
                  className="part"
                  key={part.name}
                  aria-pressed={picked}
                  aria-label={(picked ? "Remove " : "Add ") + part.name}
                  aria-description={
                    price(part.price) +
                    ", estimated new price " +
                    price(part.retail)
                  }
                  onClick={() => {
                    toggle([part]);
                    if (!picked) {
                      const index = current.photos.indexOf(part.photo);
                      setFrame(index);
                      detail.current
                        ?.querySelectorAll(".thumbs button")
                        [index]?.scrollIntoView({
                          block: "nearest",
                          inline: "nearest",
                        });
                    }
                  }}
                >
                  <span>{part.name}</span>
                  <s>{price(part.retail)}</s>
                  <b>{price(part.price)}</b>
                  <span className="tick">{picked ? "✓" : "+"}</span>
                </button>
              );
            })}
            <div className="set-total">
              <strong>
                {group.length < current.parts.length
                  ? "Remaining items"
                  : "Whole set"}
              </strong>
              <s>{price(current.retail)}</s>
              <b>{price(current.price)}</b>
            </div>
          </div>
        ) : (
          <Prices item={current} />
        )}
        <p>{current.note}</p>
        {comparisons.length ? (
          <div className="comparisons">
            {comparisons.map((ref) => (
              <a
                className="ref"
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
              >
                {ref.label} · {price(ref.price)} ↗
              </a>
            ))}
          </div>
        ) : (
          <a
            className="ref"
            href={current.url}
            target="_blank"
            rel="noreferrer"
          >
            {isSet
              ? "Compare"
              : current.estimated
                ? "Price reference"
                : "List price"}{" "}
            · {current.reference} ↗
          </a>
        )}
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              toggle(group);
              detail.current?.close();
            }}
          >
            {partial
              ? "Complete set · +" + price(current.price - sum(selected))
              : (complete ? "Remove" : "Add") +
                (isSet
                  ? group.length < current.parts.length
                    ? " remaining items"
                    : " set"
                  : "") +
                " · " +
                price(current.price)}
          </button>
          {isSet && selected.length > 0 && (
            <button
              className="primary"
              onClick={() => {
                detail.current?.close();
                cart.current?.showModal();
              }}
            >
              Review · {price(total)} →
            </button>
          )}
        </div>
      </dialog>
      <dialog ref={cart} aria-label="Your selection" onCancel={back}>
        <div className="row">
          <strong>
            {all ? "Everything" : "Your selection"} · {chosen.length}
          </strong>
          <button onClick={back}>Back</button>
        </div>
        {bundle !== null && !all && total >= bundle && (
          <button className="upgrade" onClick={showBundle}>
            Take all available items for {price(bundle)}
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
                  toggle([i]);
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
            {available.map((i) => (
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
            href={whatsapp}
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
