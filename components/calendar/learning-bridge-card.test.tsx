import { describe, expect, test } from 'bun:test';
import { renderWithProviders, screen } from '@/tests/component-render';
import { LearningBridgeCard } from './learning-bridge-card';
import '@/tests/mocks/next-navigation';

/**
 * FRESCO-968 (UX-16) made the "Cerrar" control of the help card a padded target; FRESCO-1420 raised it to the
 * 44 px the project asks for (FRESCO-478): the 20 px glyph plus 12 px of padding on each side, with the same
 * negative margin so the card does not move. happy-dom has no layout, so this pins the classes that make the
 * 44 px; the measurement itself is the browser check of FRESCO-1420.
 */

describe('LearningBridgeCard', () => {
  test('close button is a 44 px box: 20 px glyph plus 12 px of padding, with the margin that cancels it', () => {
    renderWithProviders(<LearningBridgeCard plan="free" hasMarks={false} />);

    const close = screen.getByTestId('learning_bridge_dismiss');
    expect(close).toHaveClass('p-3');
    expect(close).toHaveClass('-m-3');
    expect(close.querySelector('svg')).toHaveClass('size-5');
  });
});
