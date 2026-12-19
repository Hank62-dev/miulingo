import type { PlanTask } from "./tasks";

/** One square of the journey board: a study day. */
export type Stop = { day: string; week: number; tasks: PlanTask[]; left: number };

/** The plan's study days in order, each with how many tasks are still open. */
export function boardStops(tasks: PlanTask[]): Stop[] {
  const days = [...new Set(tasks.map((t) => t.day))].sort();
  return days.map((day) => {
    const own = tasks.filter((t) => t.day === day);
    return { day, week: own[0].week, tasks: own, left: own.filter((t) => !t.done_at).length };
  });
}

/**
 * Where Miu stands: 0 is the start, 1..n the squares, n + 1 the castle. Miu waits on the first day that is
 * not finished, so it moves by studying and not by the calendar.
 */
export function pawnStep(stops: Stop[]) {
  const open = stops.findIndex((s) => s.left > 0);
  return open < 0 ? stops.length + 1 : open + 1;
}

export type Scene = {
  name: string;
  /** Ground colours, far to near, and the lighter rim along the top of the hill. */
  ground: [string, string];
  rim: string;
  /** Names of drawings in journey-art.tsx. */
  props: string[];
};

/** The lands from the valley up to the clouds. */
export const SCENES: Scene[] = [
  { name: "Đồng cỏ", ground: ["#d3f3ae", "#9bdb84"], rim: "#ecfccf", props: ["tree", "tulips", "sheep", "house", "bush", "windmill", "tree", "tulips"] },
  { name: "Bãi biển", ground: ["#ffeebb", "#ffd98a"], rim: "#fff8dc", props: ["palm", "umbrella", "crab", "boat", "shell", "palm", "sandcastle", "crab"] },
  { name: "Rừng thông", ground: ["#9fdcab", "#5dba8a"], rim: "#c8f2cd", props: ["pine", "tent", "fox", "mushroom", "pine", "campfire", "tree", "mushroom"] },
  { name: "Xứ kẹo ngọt", ground: ["#ffdcea", "#ffacce"], rim: "#fff0f6", props: ["lollipop", "cupcake", "cane", "donut", "gumdrop", "icecream", "lollipop", "cane"] },
  { name: "Sa mạc hoàng hôn", ground: ["#ffd7ae", "#ffae83"], rim: "#ffeccf", props: ["cactus", "camel", "mesa", "balloon", "cactus", "pyramid", "rock", "cactus"] },
  { name: "Núi tuyết", ground: ["#eef7ff", "#b9dcff"], rim: "#ffffff", props: ["mountain", "snowman", "snowpine", "penguin", "igloo", "snowpine", "mountain", "penguin"] },
  { name: "Trời sao", ground: ["#8a77d6", "#57489f"], rim: "#b7a8f2", props: ["moon", "rocket", "star", "planet", "ufo", "star", "planet", "star"] },
  { name: "Vườn mây", ground: ["#ffe4f2", "#cfcaff"], rim: "#ffffff", props: ["skyisland", "sleepycloud", "balloon", "star", "cloud", "gem", "skyisland", "sleepycloud"] },
];

/** Which land each week crosses: always from the meadow to the clouds, spread evenly in between. */
export const sceneOf = (i: number, weeks: number) => SCENES[weeks <= 1 ? 0 : Math.round((i * (SCENES.length - 1)) / (weeks - 1))];

export type Point = { x: number; y: number };
export type Land = {
  week: number;
  scene: Scene;
  /** Top and bottom edges in board pixels (y grows downwards, as on screen). */
  top: number;
  bottom: number;
  sign: Point & { side: "left" | "right" };
  props: (Point & { art: string; size: number })[];
};
export type Board = {
  width: number;
  height: number;
  /** The start, each square, then the castle. */
  points: Point[];
  /** The road between each point and the next, as SVG path commands. */
  road: string[];
  lands: Land[];
};

/** Steady "random" numbers, so the scenery stays where it is between visits. */
function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Splits n squares over rows as evenly as possible: 5 over 2 rows is 3 + 2. */
function rowsOf(n: number, perRow: number) {
  const rows = Math.ceil(n / perRow);
  return Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0));
}

/**
 * Lays the board out for a given width, from the start at the bottom up to the castle at the top.
 * The squares snake from side to side; each week is one land with its sign and scenery beside the road.
 */
export function layoutBoard(weeks: { week: number; days: number }[], width: number): Board {
  const wide = width >= 640;
  const edge = wide ? 90 : 46;
  const rowHeight = wide ? 150 : 108;
  const signRoom = wide ? 74 : 66;
  const wobble = wide ? 22 : 11;
  const sky = wide ? 400 : 350;

  // Heights are first measured up from the bottom, then turned over.
  const points: Point[] = [{ x: edge, y: wide ? 62 : 52 }];
  const bands: { week: number; from: number; to: number; signAt: number; side: "left" | "right" }[] = [];
  let up = 0;
  let toRight = true;
  let n = 0;
  weeks.forEach(({ week, days }, w) => {
    const from = up;
    if (w === 0) up += wide ? 84 : 72;
    // The road comes in on one side, so the sign goes on the other.
    const side = toRight ? "right" : "left";
    const signAt = up + signRoom / 2;
    up += signRoom;
    for (const k of rowsOf(days, wide ? 7 : 4)) {
      for (let i = 0; i < k; i++) {
        const along = k === 1 ? 0.5 : i / (k - 1);
        points.push({ x: edge + (toRight ? along : 1 - along) * (width - 2 * edge), y: up + rowHeight / 2 + Math.sin(n++ * 1.9) * wobble });
      }
      up += rowHeight;
      toRight = !toRight;
    }
    bands.push({ week, from, to: up, signAt, side });
  });
  points.push({ x: width / 2, y: up + (wide ? 96 : 82) });
  const height = up + sky;
  const pts = points.map((p) => ({ x: p.x, y: height - p.y }));

  // A smooth curve through every point (Catmull-Rom), kept in pieces so the travelled part can be coloured.
  const road: string[] = [];
  const samples: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const p = { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 };
    const q = { x: c.x - (d.x - b.x) / 6, y: c.y - (d.y - b.y) / 6 };
    road.push(`C${[p.x, p.y, q.x, q.y, c.x, c.y].map((v) => v.toFixed(1)).join(" ")}`);
    for (let t = 0; t <= 1; t += 0.05) {
      const u = 1 - t;
      const mix = (k: "x" | "y") => u ** 3 * b[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t ** 3 * c[k];
      samples.push({ x: mix("x"), y: mix("y") });
    }
  }

  const signWidth = wide ? 360 : 220;
  const lands = bands.map((b, i): Land => {
    const scene = sceneOf(i, bands.length);
    const top = height - b.to;
    const bottom = height - b.from;
    const sign = { x: b.side === "left" ? edge / 3 : width - edge / 3, y: height - b.signAt, side: b.side };
    const random = seeded(b.week * 9973 + Math.round(width));
    const props: Land["props"] = [];
    const want = Math.round(((bottom - top) * width) / (wide ? 34_000 : 17_000));
    for (let tries = 0; tries < 400 && props.length < want; tries++) {
      const size = (wide ? 66 : 42) + random() * (wide ? 34 : 18);
      const r = size / 2;
      const at = { x: r + random() * (width - size), y: top + r + 10 + random() * (bottom - top - size - 10) };
      const onSign = Math.abs(at.y - sign.y) < r + 30 && (b.side === "left" ? at.x - r < sign.x + signWidth : at.x + r > sign.x - signWidth);
      // Clear of the road and the squares on it, with room above each square for Miu's feet.
      const onRoad = samples.some((s) => Math.hypot(s.x - at.x, s.y - at.y) < r * 0.85 + (wide ? 44 : 33));
      const onProp = props.some((o) => Math.hypot(o.x - at.x, o.y - at.y) < r + o.size / 2 + 6);
      if (!onSign && !onRoad && !onProp) props.push({ ...at, size, art: scene.props[props.length % scene.props.length] });
    }
    // Nearer things overlap farther ones.
    return { week: b.week, scene, top, bottom, sign, props: props.sort((a, z) => a.y - z.y) };
  });

  return { width, height, points: pts, road, lands };
}
