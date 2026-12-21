import { describe, expect, test } from 'bun:test';
import { buildTodayText, NO_MENU_TEXT } from './today-text';

// FRESCO-1449 — the sentence Siri says aloud: dish names in meal order, nothing else, and a fixed line when there is no menu.

describe('buildTodayText', () => {
  test('names each meal in order, whatever the order of the dishes', () => {
    expect(buildTodayText([
      { tipo: 'cena', nombre: 'Tortilla' },
      { tipo: 'desayuno', nombre: 'Tostadas con tomate' },
      { tipo: 'comida', nombre: 'Lentejas' },
    ])).toBe('Hoy toca: desayuno, Tostadas con tomate; comida, Lentejas; cena, Tortilla.');
  });

  test('joins several dishes of one meal with commas and a final "y"', () => {
    expect(buildTodayText([
      { tipo: 'comida', nombre: 'Ensalada' },
      { tipo: 'comida', nombre: 'Lentejas' },
      { tipo: 'comida', nombre: 'Fruta' },
    ])).toBe('Hoy toca: comida, Ensalada, Lentejas y Fruta.');
    expect(buildTodayText([{ tipo: 'cena', nombre: 'Sopa' }, { tipo: 'cena', nombre: 'Tortilla' }])).toBe('Hoy toca: cena, Sopa y Tortilla.');
  });

  test('skips a meal with no dish', () => {
    expect(buildTodayText([{ tipo: 'cena', nombre: 'Tortilla' }])).toBe('Hoy toca: cena, Tortilla.');
  });

  test('says there is no menu when there is no dish', () => {
    expect(buildTodayText([])).toBe(NO_MENU_TEXT);
  });
});
