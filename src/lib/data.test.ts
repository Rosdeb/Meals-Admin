import { describe, expect, it } from 'vitest';
import { mapMess } from './data';

describe('mapMess', () => {
  it('maps configured meal defaults and supplies defaults for older settings', () => {
    expect(mapMess({ settings: { defaultBreakfast: 0.5, defaultLunch: 0, defaultDinner: 1 } }).settings).toMatchObject({
      defaultBreakfast: 0.5,
      defaultLunch: 0,
      defaultDinner: 1,
    });

    expect(mapMess({}).settings).toMatchObject({
      defaultBreakfast: 0,
      defaultLunch: 1,
      defaultDinner: 1,
    });
  });
});
