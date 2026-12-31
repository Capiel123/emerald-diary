/** Safe, subtle haptic feedback for mobile devices that support Vibration API */
export function triggerHaptic(pattern: number | number[], enabled = true): void {
  if (!enabled || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore on unsupported browsers
  }
}

export const HAPTIC_PATTERNS = {
  softTap: 14,
  phaseShift: 22,
  evPulse: 18,
  evFast: [14, 40, 14],
  malaComplete: [30, 80, 30, 80, 50],
  sessionDone: [35, 90, 55],
};
