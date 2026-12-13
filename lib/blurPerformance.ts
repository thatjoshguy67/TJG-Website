/** Only active scroll frames count. A longer recovery window and cooldown
 * avoid switching materials back and forth on borderline hardware. */
export function createBlurMonitor() {
  let light = false;
  let retryAfter = 0;
  let samples = 0;
  let slow = 0;
  let runs = 0;
  return {
    idle() {
      samples = slow = 0;
    },
    frame(now: number, duration: number): 'light' | 'full' | undefined {
      if (duration > 32) slow++;
      if (++samples < 16) return;
      const qualifies = light ? slow <= 1 && now >= retryAfter : slow >= 8;
      runs = qualifies ? runs + 1 : 0;
      samples = slow = 0;
      if (runs < (light ? 4 : 2)) return;
      runs = 0;
      light = !light;
      if (light) retryAfter = now + 15_000;
      return light ? 'light' : 'full';
    },
  };
}
