import { describe, expect, test } from 'bun:test';
import { staggerItem } from './stagger-item';

describe('staggerItem', () => {
  test('FRESCO-1450: marks the item and carries its position as `--i`', () => {
    const props = staggerItem(2);

    expect(props['data-stagger-item']).toBe('');
    expect((props.style as Record<string, unknown>)['--i']).toBe(2);
  });
});
