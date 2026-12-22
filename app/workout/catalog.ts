// The training plan and every exercise it uses. History refers to exercises by id, so never remove or rename one.
export type PlanId = "A" | "B" | "C" | "R";
export type TrainingMode = "gym" | "home";
type RecoveryExerciseId = "recovery-walk" | "recovery-cycle" | "recovery-mobility";
export type ExerciseId =
  | "leg-press"
  | "chest-press"
  | "lat-pulldown"
  | "seated-row"
  | "shoulder-press"
  | "dumbbell-bench"
  | "dumbbell-rdl"
  | "dumbbell-glute-bridge"
  | "supported-split-squat"
  | "lateral-raise"
  | "biceps-curl"
  | "triceps-extension"
  | "calf-raise"
  | "easy-cardio"
  | RecoveryExerciseId
  | "home-split-squat"
  | "home-incline-push-up"
  | "home-push-up"
  | "home-row"
  | "home-rdl"
  | "home-glute-bridge"
  | "home-shoulder-press"
  | "home-lateral-raise"
  | "home-reverse-fly"
  | "home-curl"
  | "home-triceps"
  | "home-calf-raise";

export type Exercise = {
  id: ExerciseId;
  name: string;
  equipment: string;
  image: string;
  muscle: string;
  usesWeight: boolean;
  defaultWeight?: string;
  defaultReps?: string;
  weightLabel?: string;
  timed?: boolean;
  cues: string[];
};

export type PlanExercise = {
  exerciseId: ExerciseId;
  sets: number;
  min: number;
  max: number;
  restSeconds: number;
};

export type Plan = {
  id: PlanId;
  label: string;
  title: string;
  duration: string;
  gymExercises: PlanExercise[];
  homeExercises: PlanExercise[];
};

type ExerciseCatalog = { [Key in ExerciseId]: Exercise };
type PlanCatalog = { [Key in PlanId]: Plan };

export const exercises: ExerciseCatalog = {
  "leg-press": {
    id: "leg-press",
    name: "Leg press",
    equipment: "Matrix leg press",
    image: "/gym/leg-press.webp",
    muscle: "Quads · glutes",
    usesWeight: true,
    defaultWeight: "30",
    cues: [
      "Keep your hips and back against the pads.",
      "Track your knees over your toes.",
      "Stop before your hips curl from the seat.",
    ],
  },
  "chest-press": {
    id: "chest-press",
    name: "Chest press",
    equipment: "Matrix chest press",
    image: "/gym/chest-press.webp",
    muscle: "Chest · triceps",
    usesWeight: true,
    defaultWeight: "10",
    cues: [
      "Set the handles near your mid-chest.",
      "Keep your shoulders down against the pad.",
      "Press smoothly without locking your elbows.",
    ],
  },
  "lat-pulldown": {
    id: "lat-pulldown",
    name: "Lat pulldown",
    equipment: "Matrix lat pulldown",
    image: "/gym/lat-pulldown.webp",
    muscle: "Lats · biceps",
    usesWeight: true,
    defaultWeight: "20",
    cues: [
      "Lock your thighs under the pads.",
      "Keep your chest tall.",
      "Pull toward your upper chest without swinging.",
    ],
  },
  "seated-row": {
    id: "seated-row",
    name: "Seated row",
    equipment: "Matrix seated row",
    image: "/gym/seated-row.webp",
    muscle: "Upper back · biceps",
    usesWeight: true,
    defaultWeight: "20",
    cues: [
      "Sit tall with your feet planted.",
      "Pull the handles toward your lower ribs.",
      "Return slowly without rounding your back.",
    ],
  },
  "shoulder-press": {
    id: "shoulder-press",
    name: "Shoulder press",
    equipment: "Matrix shoulder press",
    image: "/gym/shoulder-press.webp",
    muscle: "Shoulders · triceps",
    usesWeight: true,
    defaultWeight: "5",
    cues: [
      "Set the handles close to shoulder height.",
      "Keep your ribs down against the pad.",
      "Press up without shrugging.",
    ],
  },
  "dumbbell-bench": {
    id: "dumbbell-bench",
    name: "Incline dumbbell press",
    equipment: "Adjustable bench + dumbbells",
    image: "/exercises/gym-visual/incline-dumbbell-press.gif",
    muscle: "Chest · triceps",
    usesWeight: true,
    defaultWeight: "6",
    weightLabel: "kg each",
    cues: [
      "Plant both feet on the floor.",
      "Lower the dumbbells beside your chest.",
      "Keep your wrists over your elbows.",
    ],
  },
  "dumbbell-rdl": {
    id: "dumbbell-rdl",
    name: "Dumbbell Romanian deadlift",
    equipment: "Dumbbells",
    image: "/exercises/gym-visual/dumbbell-romanian-deadlift.gif",
    muscle: "Hamstrings · glutes",
    usesWeight: true,
    defaultWeight: "8",
    weightLabel: "kg each",
    cues: [
      "Keep a small bend in your knees.",
      "Push your hips backward.",
      "Stop when your hamstrings stretch.",
    ],
  },
  "dumbbell-glute-bridge": {
    id: "dumbbell-glute-bridge",
    name: "Dumbbell glute bridge",
    equipment: "Exercise mat + one dumbbell",
    image: "/exercises/gym-visual/glute-bridge.gif",
    muscle: "Glutes · hamstrings",
    usesWeight: true,
    defaultWeight: "8",
    weightLabel: "kg total",
    cues: [
      "Pad the dumbbell with a folded towel and hold it across your hips.",
      "Push through your whole foot.",
      "Squeeze your glutes without arching your back.",
    ],
  },
  "supported-split-squat": {
    id: "supported-split-squat",
    name: "Supported split squat",
    equipment: "Dumbbell rack + optional dumbbell",
    image: "/exercises/gym-visual/supported-split-squat.gif",
    muscle: "Quads · glutes",
    usesWeight: true,
    defaultWeight: "0",
    weightLabel: "kg total",
    cues: [
      "Hold the rack lightly for balance and start with body weight.",
      "Lower straight down while keeping your front heel planted.",
      "Finish all reps on one leg, then switch legs.",
    ],
  },
  "lateral-raise": {
    id: "lateral-raise",
    name: "Dumbbell lateral raise",
    equipment: "Light dumbbells",
    image: "/exercises/gym-visual/dumbbell-lateral-raise.gif",
    muscle: "Side shoulders",
    usesWeight: true,
    defaultWeight: "3",
    weightLabel: "kg each",
    cues: [
      "Use light dumbbells.",
      "Keep a small bend in your elbows.",
      "Lift to shoulder height without swinging.",
    ],
  },
  "biceps-curl": {
    id: "biceps-curl",
    name: "Dumbbell curl",
    equipment: "Dumbbells",
    image: "/exercises/gym-visual/dumbbell-curl.gif",
    muscle: "Biceps",
    usesWeight: true,
    defaultWeight: "5",
    weightLabel: "kg each",
    cues: [
      "Keep your elbows beside your body.",
      "Curl without leaning backward.",
      "Lower the dumbbells under control.",
    ],
  },
  "triceps-extension": {
    id: "triceps-extension",
    name: "Overhead triceps extension",
    equipment: "One dumbbell",
    image: "/exercises/gym-visual/overhead-triceps-extension.gif",
    muscle: "Triceps",
    usesWeight: true,
    defaultWeight: "6",
    weightLabel: "kg total",
    cues: [
      "Hold one dumbbell with both hands.",
      "Keep your elbows close to your head.",
      "Move slowly behind your head.",
    ],
  },
  "calf-raise": {
    id: "calf-raise",
    name: "Standing calf raise",
    equipment: "Dumbbells or body weight",
    image: "/exercises/gym-visual/standing-calf-raise.gif",
    muscle: "Calves",
    usesWeight: true,
    defaultWeight: "0",
    cues: [
      "Hold the rack for balance if needed.",
      "Rise onto the balls of your feet.",
      "Pause at the top, then lower slowly.",
    ],
  },
  "easy-cardio": {
    id: "easy-cardio",
    name: "Easy walk, bike, or march",
    equipment: "Outside, treadmill, stationary bike, or open floor",
    image: "/gym/overview.webp",
    muscle: "Recovery",
    usesWeight: false,
    defaultReps: "20",
    timed: true,
    cues: [
      "Start slowly for 3 minutes.",
      "Stay at 2 or 3 out of 10 effort. Speak in full sentences.",
      "Slow down for the last 2 minutes.",
    ],
  },
  "recovery-walk": {
    id: "recovery-walk",
    name: "Easy walk",
    equipment: "Outside or treadmill",
    image: "/gym/overview.webp",
    muscle: "Light activity",
    usesWeight: false,
    defaultReps: "20",
    timed: true,
    cues: [
      "Start slowly for 3 minutes.",
      "Stay at 2 or 3 out of 10 effort. Speak in full sentences.",
      "Slow down for the last 2 minutes.",
    ],
  },
  "recovery-cycle": {
    id: "recovery-cycle",
    name: "Easy bike ride",
    equipment: "Stationary bike or bicycle",
    image: "/gym/overview.webp",
    muscle: "Low-impact activity",
    usesWeight: false,
    defaultReps: "20",
    timed: true,
    cues: [
      "Use low resistance and an easy pace.",
      "Stay at 2 or 3 out of 10 effort. Speak in full sentences.",
      "Stop if pedaling makes your soreness worse.",
    ],
  },
  "recovery-mobility": {
    id: "recovery-mobility",
    name: "Gentle mobility",
    equipment: "Open floor or exercise mat",
    image: "/gym/overview.webp",
    muscle: "Comfort and range of motion",
    usesWeight: false,
    defaultReps: "10",
    timed: true,
    cues: [
      "Move gently through areas that feel stiff.",
      "Try ankle rocks, hip rotations, and upper-back rotations.",
      "Do not force a stretch or use mobility to push through pain.",
    ],
  },
  "home-split-squat": {
    id: "home-split-squat",
    name: "Supported split squat",
    equipment: "Stable chair for balance",
    image: "/exercises/gym-visual/supported-split-squat.gif",
    muscle: "Quads · glutes",
    usesWeight: false,
    cues: [
      "Hold a stable chair lightly for balance.",
      "Lower straight down with control.",
      "Keep your front heel on the floor.",
    ],
  },
  "home-incline-push-up": {
    id: "home-incline-push-up",
    name: "Incline push-up",
    equipment: "Stable counter or heavy table",
    image: "/exercises/gym-visual/incline-push-up.gif",
    muscle: "Chest · triceps",
    usesWeight: false,
    cues: [
      "Use a surface that cannot slide.",
      "Keep your body in one straight line.",
      "Lower your chest toward the edge.",
    ],
  },
  "home-push-up": {
    id: "home-push-up",
    name: "Push-up",
    equipment: "Floor or exercise mat",
    image: "/exercises/gym-visual/push-up.gif",
    muscle: "Chest · triceps",
    usesWeight: false,
    cues: [
      "Use your knees if full push-ups are too hard.",
      "Keep your body in one straight line.",
      "Stop before your hips or shoulders sag.",
    ],
  },
  "home-row": {
    id: "home-row",
    name: "One-arm backpack row",
    equipment: "Zipped backpack + stable chair",
    image: "/exercises/gym-visual/one-arm-row.gif",
    muscle: "Upper back · biceps",
    usesWeight: true,
    defaultWeight: "5",
    weightLabel: "kg total",
    cues: [
      "Zip the backpack and brace one hand on a chair.",
      "Pull the bag toward your lower ribs.",
      "Keep your back still as you lower it.",
    ],
  },
  "home-rdl": {
    id: "home-rdl",
    name: "Backpack Romanian deadlift",
    equipment: "Zipped backpack",
    image: "/exercises/gym-visual/dumbbell-romanian-deadlift.gif",
    muscle: "Hamstrings · glutes",
    usesWeight: true,
    defaultWeight: "5",
    weightLabel: "kg total",
    cues: [
      "Hold the backpack close to your legs.",
      "Push your hips backward.",
      "Stop when your hamstrings stretch.",
    ],
  },
  "home-glute-bridge": {
    id: "home-glute-bridge",
    name: "Floor glute bridge",
    equipment: "Floor or exercise mat",
    image: "/exercises/gym-visual/glute-bridge.gif",
    muscle: "Glutes · hamstrings",
    usesWeight: false,
    cues: [
      "Place your feet near your hips.",
      "Push through your whole foot.",
      "Squeeze your glutes without arching your back.",
    ],
  },
  "home-shoulder-press": {
    id: "home-shoulder-press",
    name: "Seated bottle shoulder press",
    equipment: "Two water bottles + chair",
    image: "/exercises/gym-visual/seated-dumbbell-press.gif",
    muscle: "Shoulders · triceps",
    usesWeight: true,
    defaultWeight: "1",
    weightLabel: "kg each",
    cues: [
      "Sit tall with both feet on the floor.",
      "Start with the bottles at shoulder height.",
      "Press without leaning backward.",
    ],
  },
  "home-lateral-raise": {
    id: "home-lateral-raise",
    name: "Bottle lateral raise",
    equipment: "Two light water bottles",
    image: "/exercises/gym-visual/dumbbell-lateral-raise.gif",
    muscle: "Side shoulders",
    usesWeight: true,
    defaultWeight: "1",
    weightLabel: "kg each",
    cues: [
      "Use light bottles.",
      "Keep a small bend in your elbows.",
      "Lift to shoulder height without swinging.",
    ],
  },
  "home-reverse-fly": {
    id: "home-reverse-fly",
    name: "Bottle reverse fly",
    equipment: "Two light water bottles",
    image: "/exercises/gym-visual/dumbbell-reverse-fly.gif",
    muscle: "Rear shoulders · upper back",
    usesWeight: true,
    defaultWeight: "1",
    weightLabel: "kg each",
    cues: [
      "Push your hips back and keep your back still.",
      "Open your arms out to the sides.",
      "Use a small, controlled range.",
    ],
  },
  "home-curl": {
    id: "home-curl",
    name: "Backpack or bottle curl",
    equipment: "Backpack or water bottles",
    image: "/exercises/gym-visual/dumbbell-curl.gif",
    muscle: "Biceps",
    usesWeight: true,
    defaultWeight: "5",
    weightLabel: "kg total",
    cues: [
      "Keep your elbows beside your body.",
      "Curl without leaning backward.",
      "Lower the load slowly.",
    ],
  },
  "home-triceps": {
    id: "home-triceps",
    name: "Backpack triceps extension",
    equipment: "Light, zipped backpack",
    image: "/exercises/gym-visual/overhead-triceps-extension.gif",
    muscle: "Triceps",
    usesWeight: true,
    defaultWeight: "5",
    weightLabel: "kg total",
    cues: [
      "Hold the backpack securely with both hands.",
      "Keep your elbows close to your head.",
      "Use a light load and move slowly.",
    ],
  },
  "home-calf-raise": {
    id: "home-calf-raise",
    name: "Single-leg calf raise",
    equipment: "Stable chair for balance",
    image: "/exercises/gym-visual/standing-calf-raise.gif",
    muscle: "Calves",
    usesWeight: false,
    cues: [
      "Hold a stable chair lightly.",
      "Rise onto the ball of one foot.",
      "Pause at the top, then lower slowly.",
    ],
  },
};

export const plans: PlanCatalog = {
  A: {
    id: "A",
    label: "Day 1",
    title: "Full body · chest + lats",
    duration: "45–55 min",
    gymExercises: [
      { exerciseId: "leg-press", sets: 3, min: 8, max: 12, restSeconds: 150 },
      { exerciseId: "chest-press", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "lat-pulldown", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "supported-split-squat", sets: 2, min: 8, max: 12, restSeconds: 90 },
      { exerciseId: "lateral-raise", sets: 2, min: 12, max: 15, restSeconds: 75 },
      { exerciseId: "calf-raise", sets: 2, min: 12, max: 20, restSeconds: 75 },
    ],
    homeExercises: [
      { exerciseId: "home-split-squat", sets: 3, min: 8, max: 15, restSeconds: 90 },
      { exerciseId: "home-incline-push-up", sets: 3, min: 6, max: 15, restSeconds: 90 },
      { exerciseId: "home-row", sets: 3, min: 10, max: 15, restSeconds: 90 },
      { exerciseId: "home-glute-bridge", sets: 3, min: 12, max: 20, restSeconds: 90 },
      { exerciseId: "home-lateral-raise", sets: 2, min: 12, max: 20, restSeconds: 60 },
      { exerciseId: "home-calf-raise", sets: 2, min: 12, max: 20, restSeconds: 60 },
    ],
  },
  B: {
    id: "B",
    label: "Day 2",
    title: "Full body · back + shoulders",
    duration: "45–55 min",
    gymExercises: [
      { exerciseId: "leg-press", sets: 3, min: 10, max: 15, restSeconds: 150 },
      { exerciseId: "seated-row", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "shoulder-press", sets: 2, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "supported-split-squat", sets: 2, min: 8, max: 12, restSeconds: 90 },
      { exerciseId: "dumbbell-bench", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "biceps-curl", sets: 2, min: 10, max: 15, restSeconds: 75 },
    ],
    homeExercises: [
      { exerciseId: "home-split-squat", sets: 3, min: 8, max: 15, restSeconds: 90 },
      { exerciseId: "home-row", sets: 3, min: 10, max: 15, restSeconds: 90 },
      { exerciseId: "home-shoulder-press", sets: 2, min: 8, max: 15, restSeconds: 90 },
      { exerciseId: "home-glute-bridge", sets: 3, min: 12, max: 20, restSeconds: 90 },
      { exerciseId: "home-incline-push-up", sets: 3, min: 6, max: 15, restSeconds: 90 },
      { exerciseId: "home-curl", sets: 2, min: 10, max: 20, restSeconds: 60 },
    ],
  },
  C: {
    id: "C",
    label: "Day 3",
    title: "Full body · balanced",
    duration: "45–60 min",
    gymExercises: [
      { exerciseId: "leg-press", sets: 3, min: 8, max: 12, restSeconds: 150 },
      { exerciseId: "chest-press", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "lat-pulldown", sets: 3, min: 8, max: 12, restSeconds: 120 },
      { exerciseId: "supported-split-squat", sets: 2, min: 8, max: 12, restSeconds: 90 },
      { exerciseId: "seated-row", sets: 2, min: 10, max: 15, restSeconds: 120 },
      { exerciseId: "triceps-extension", sets: 2, min: 10, max: 15, restSeconds: 75 },
    ],
    homeExercises: [
      { exerciseId: "home-split-squat", sets: 3, min: 8, max: 15, restSeconds: 90 },
      { exerciseId: "home-glute-bridge", sets: 3, min: 12, max: 20, restSeconds: 90 },
      { exerciseId: "home-push-up", sets: 3, min: 6, max: 15, restSeconds: 90 },
      { exerciseId: "home-row", sets: 3, min: 10, max: 15, restSeconds: 90 },
      { exerciseId: "home-reverse-fly", sets: 2, min: 12, max: 20, restSeconds: 60 },
      { exerciseId: "home-triceps", sets: 2, min: 10, max: 20, restSeconds: 60 },
    ],
  },
  R: {
    id: "R",
    label: "Rest day",
    title: "Recover for your next session",
    duration: "10–30 min",
    gymExercises: [
      { exerciseId: "recovery-walk", sets: 1, min: 15, max: 30, restSeconds: 0 },
    ],
    homeExercises: [
      { exerciseId: "recovery-walk", sets: 1, min: 15, max: 30, restSeconds: 0 },
    ],
  },
};
