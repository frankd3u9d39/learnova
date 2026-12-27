/**
 * Lexi's walk, as joint angles over one stride (p = 0..1, starting when the heel touches down).
 * The curves follow a human gait: heel strike, weight on a nearly straight leg, push off the toes, then the
 * knee folds to carry the foot through. All angles are degrees; + means forwards (hip), bent (knee), toes up (foot).
 */
const HIP = [[0, 27], [0.12, 23], [0.3, 6], [0.5, -17], [0.6, -14], [0.75, 14], [0.88, 29]];
const KNEE = [[0, 4], [0.12, 13], [0.3, 5], [0.5, 13], [0.62, 42], [0.73, 56], [0.88, 22]];
const FOOT = [[0, 17], [0.1, 0], [0.38, 0], [0.5, -14], [0.62, -46], [0.76, -18], [0.9, 12]];

const wrap = (p) => ((p % 1) + 1) % 1;

function curve(keys, at) {
  const p = wrap(at);
  const n = keys.length;
  let i = n - 1;
  while (i > 0 && keys[i][0] > p) i--;
  const key = (j) => { const turn = Math.floor(j / n); const k = keys[((j % n) + n) % n]; return [k[0] + turn, k[1]]; };
  const [a, b, c, d] = [key(i - 1), key(i), key(i + 1), key(i + 2)];
  const span = c[0] - b[0];
  const t = (p - b[0]) / span;
  const m1 = ((c[1] - a[1]) / (c[0] - a[0])) * span;
  const m2 = ((d[1] - b[1]) / (d[0] - b[0])) * span;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2;
}

// joints in side-view artwork coordinates
export const J = { hip: [489, 374], knee: [484, 411], ankle: [477, 437], shoulder: [490, 282], elbow: [490, 318] };
const HEEL = [457, 458], TOE = [510, 458], FLOOR = 458;

const spin = ([x, y], deg) => { const r = (deg * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
const from = (a, b) => [b[0] - a[0], b[1] - a[1]];

function leg(p, k) {
  const hip = curve(HIP, p), knee = curve(KNEE, p);
  // the drawn leg leans back a little, so walking adds that lean back in
  const thigh = -(hip + 7) * k;
  const shin = (knee - hip - 14) * k;
  const foot = -curve(FOOT, p) * k;
  const a = spin(from(J.hip, J.knee), thigh), b = spin(from(J.knee, J.ankle), shin);
  const ankleY = J.hip[1] + a[1] + b[1];
  const low = Math.max(ankleY + spin(from(J.ankle, HEEL), foot)[1], ankleY + spin(from(J.ankle, TOE), foot)[1]);
  return { thigh, knee: shin - thigh, ankle: foot - shin, low };
}

function arm(p, k) {
  const swing = -Math.cos(2 * Math.PI * p); // opposite to the leg on the same side
  return { shoulder: -(swing * 25 + 2) * k, elbow: -(11 + 9 * swing) * k };
}

/** The whole pose at stride position p. k fades the walk in and out (0 = standing with arms down). */
export function walkPose(p, k) {
  const near = leg(p, k), far = leg(p + 0.5, k);
  return {
    near, far,
    nearArm: arm(p, k), farArm: arm(p + 0.5, k),
    rise: FLOOR - Math.max(near.low, far.low), // whichever foot is lowest stands on the floor
    lean: (2.5 + 0.8 * Math.cos(4 * Math.PI * p)) * k,
    head: (-2 + 1.6 * Math.cos(4 * Math.PI * (p - 0.08))) * k,
  };
}
