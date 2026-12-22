import { exercises, plans, type Exercise, type ExerciseId } from "./catalog";

const machines: ExerciseId[] = ["leg-press", "chest-press", "lat-pulldown", "seated-row", "shoulder-press"];
const rules = [
  ["Choose the next day", "Follow Day 1, Day 2, then Day 3. If you miss one, carry on from there."],
  ["Use a manageable weight", "Finish each set when you could still do two clean reps."],
  ["Tick every set", "The page remembers your weight and reps, and sets your next target from them."],
  ["Rest between gym days", "Train three days a week. Your streak counts weeks, so rest days never break it."],
];
export function Guide() {
  return (
    <section>
      <p className="eyebrow">How to use the plan</p><h1>Four rules</h1>
      <ol className="rules">{rules.map(([title, text], index) => <li className="card" key={title}><span className="number">{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
      <article className="card dark improve">
        <p className="eyebrow">How to improve</p><h2>Keep the weight. Add one rep.</h2>
        <dl><div><dt>This workout</dt><dd>30 kg × 10, 9, 8</dd></div><div><dt>Next workout</dt><dd>30 kg × 11, 10, 9</dd></div><div><dt>After 12, 12, 12</dt><dd>Add the smallest weight and start near 8 reps again.</dd></div></dl>
      </article>
      <article className="card"><h2>The three days</h2>
        {(["A", "B", "C"] as const).map(id => (
          <details key={id}><summary><strong>{plans[id].label}</strong> {plans[id].title}</summary>
            {(["gymExercises", "homeExercises"] as const).map(place => <div key={place}><h3>{place === "gymExercises" ? "Gym" : "Home"}</h3><ul className="plain">{plans[id][place].map(item => <li key={item.exerciseId}><span>{exercises[item.exerciseId].name}</span><span>{item.sets} × {item.min}–{item.max}</span></li>)}</ul></div>)}
          </details>
        ))}
      </article>
      <article className="card lime"><h2>Rest days</h2>
        <p>Sleep at least 7 hours. Aim for 130 to 160 g of protein across normal meals. An easy walk, a bike ride or some mobility is fine if you can still talk in full sentences. Doing nothing is fine too.</p>
        <p>Sources: <a href="https://odphp.health.gov/our-work/nutrition-physical-activity/physical-activity-guidelines/current-guidelines/top-10-things-know">activity guidelines</a>, <a href="https://aasm.org/resources/pdf/adultsleepdurationconsensus.pdf">sleep</a>, <a href="https://pubmed.ncbi.nlm.nih.gov/28642676/">protein</a>.</p>
      </article>
    </section>
  );
}
export function Equipment({ onOpen }: { onOpen: (exercise: Exercise) => void }) {
  return (
    <section>
      <p className="eyebrow">Your gym</p><h1>Five machines you need</h1>
      <div className="machines">{machines.map(id => <button type="button" className="card" key={id} onClick={() => onOpen(exercises[id])}><img src={`/workout${exercises[id].image}`} alt="" loading="lazy" /><strong>{exercises[id].name}</strong><span>{exercises[id].muscle}</span></button>)}</div>
    </section>
  );
}
