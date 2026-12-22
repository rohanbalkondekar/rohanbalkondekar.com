"use client";
import { useState } from "react";
import { exercises, plans, type Exercise, type ExerciseId } from "./catalog";
import { ExerciseDetail } from "./parts";

const machines: ExerciseId[] = ["leg-press", "chest-press", "lat-pulldown", "seated-row", "shoulder-press"];
export function Plan() {
  const [detail, setDetail] = useState<Exercise | null>(null);
  return (
    <>
      <section>
        <h2>How the plan works</h2>
        <ol className="rules">
          <li><strong>Train three days a week.</strong> Go Day 1, Day 2, Day 3, then around again. If you miss one, carry on from there.</li>
          <li><strong>Stop with two clean reps left.</strong> Log how many you had left. If it says 0, the next target stays the same.</li>
          <li><strong>Add a rep, then add weight.</strong> When every set reaches the top of the range, the next target goes up by the smallest step and starts again at the bottom.</li>
          <li><strong>Rest between gym days.</strong> Your streak counts weeks, so a rest day never breaks it.</li>
        </ol>
      </section>
      <section>
        <h2>The three days</h2>
        {(["A", "B", "C"] as const).map(id => (
          <details key={id}><summary>{plans[id].label}<span>{plans[id].title}</span></summary>
            {(["gymExercises", "homeExercises"] as const).map(place => <div key={place}><h3>{place === "gymExercises" ? "Gym" : "Home"}</h3><ul className="plain">{plans[id][place].map(item => <li key={item.exerciseId}><button type="button" className="link" onClick={() => setDetail(exercises[item.exerciseId])}>{exercises[item.exerciseId].name}</button><span className="mono">{item.sets} × {item.min}–{item.max}</span></li>)}</ul></div>)}
          </details>
        ))}
      </section>
      <section>
        <h2>Machines</h2>
        <div className="machines">{machines.map(id => <button type="button" key={id} onClick={() => setDetail(exercises[id])}><img src={`/workout${exercises[id].image}`} alt="" loading="lazy" /><strong>{exercises[id].name}</strong><span>{exercises[id].muscle}</span></button>)}</div>
      </section>
      <section>
        <h2>Rest days</h2>
        <p>Sleep at least 7 hours. Aim for 130 to 160 g of protein across normal meals. An easy walk, a bike ride or some mobility is fine if you can still talk in full sentences. Doing nothing is fine too.</p>
        <p>Sources: <a className="link" href="https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines/top-10-things-know">activity guidelines</a>, <a className="link" href="https://aasm.org/resources/pdf/adultsleepdurationconsensus.pdf">sleep</a>, <a className="link" href="https://pubmed.ncbi.nlm.nih.gov/28642676/">protein</a>.</p>
        <p>Stop if you feel sharp pain. Get medical help for chest pain, fainting or unusual breathing trouble.</p>
      </section>
      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
