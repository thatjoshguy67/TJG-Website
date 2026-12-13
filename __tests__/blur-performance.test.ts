import { createBlurMonitor } from '../lib/blurPerformance';

test('blur drops only after sustained slow frames and recovers after stable scrolling', () => {
  const monitor = createBlurMonitor();
  let now = 0;
  function run(duration: number, frames = 16) {
    return Array.from({ length: frames }, () => monitor.frame(now += duration, duration)).filter(Boolean);
  }
  expect(run(40, 15)).toEqual([]);
  monitor.idle();
  expect(run(40)).toEqual([]);
  expect(run(16)).toEqual([]);
  expect(run(40, 32)).toEqual(['light']);
  expect(run(16, 80)).toEqual([]);
  now += 15_000;
  expect(run(16, 48)).toEqual([]);
  expect(run(40)).toEqual([]);
  expect(run(16, 64)).toEqual(['full']);
  expect(run(40, 32)).toEqual(['light']);
});
