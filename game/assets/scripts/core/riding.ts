/** Platform-neutral longitudinal and lateral bicycle simulation (metres, seconds, radians). */
export type RideState = {
  distance: number; speed: number; lateral: number; steer: number;
  crankAngle: number; wheelAngle: number; pedaling: boolean;
  cruiseEnabled: boolean; started: boolean;
};
export type RideInput = { pedal: boolean; brake: boolean; steer: number; cruiseEnabled: boolean };

export function createRideState(): RideState {
  return { distance: 0, speed: 0, lateral: 0, steer: 0, crankAngle: 0,
    wheelAngle: 0, pedaling: false, cruiseEnabled: true, started: false };
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Advance by one fixed simulation step. Angles accumulate; interpolate before wrapping for display. */
export function stepRide(state: RideState, input: RideInput, slope: number, dt: number): RideState {
  if (!Number.isFinite(dt) || dt <= 0) return { ...state };
  const cruiseEnabled = input.cruiseEnabled;
  const started = state.started || (input.pedal && !input.brake);
  if (!started) return { ...state, cruiseEnabled, pedaling: false, steer: 0 };
  const grade = Number.isFinite(slope) ? clamp(slope, -0.4, 0.4) : 0;
  const resistance = 0.12 + 0.008 * state.speed * state.speed + 9.81 * grade / Math.sqrt(1 + grade * grade);
  // Rider effort is bounded. Descending faster than the cruising target disengages auto-pedaling.
  const drive = input.brake ? 0 : input.pedal ? clamp(1.7 - 0.14 * state.speed, 0, 1.7)
    : cruiseEnabled ? clamp((4.65 - state.speed) * 0.9 + resistance, 0, 1.4) : 0;
  const a = drive - resistance - (input.brake ? 5 : 0);
  const speed = clamp(state.speed + a * dt, 0, 15);
  const movingTime = a < 0 && speed === 0 ? Math.min(dt, state.speed / -a) : dt;
  const travel = (state.speed + speed) * 0.5 * movingTime;
  const target = Number.isFinite(input.steer) ? clamp(input.steer, -1, 1) : 0;
  const steer = state.steer + (target - state.steer) * (1 - Math.exp(-8 * dt));
  const pedaling = drive > 0 && speed > 0;
  return { distance: state.distance + travel, speed,
    lateral: clamp(state.lateral + steer * travel * 0.36, -2.2, 2.2),
    steer, crankAngle: state.crankAngle + (pedaling ? travel / 0.94 : 0),
    wheelAngle: state.wheelAngle + travel / 0.35, pedaling, cruiseEnabled,
    started: speed > 0 || (input.pedal && !input.brake) };
}
