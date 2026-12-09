export function motionScore(previous, current, noiseFloor = 3) {
  if (!previous || previous.length !== current.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < current.length; i++) sum += Math.max(0, Math.abs(previous[i] - current[i]) - noiseFloor);
  return sum / current.length;
}
