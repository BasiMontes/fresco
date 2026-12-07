import { describe, expect, test } from 'bun:test';
import { readUserDataForExport } from '@/lib/api/profile-export';
import { createMockClient } from '@/lib/fixtures/mock-supabase-client';

describe('readUserDataForExport', () => {
  test('reads the ten tables of that user, each filtered to that user only', async () => {
    const { client, callsOf } = createMockClient({ data: null });

    const { client: feedbackClient, callsOf: feedbackCallsOf } = createMockClient({ data: null });

    const exported = await readUserDataForExport({ client, feedbackClient }, 'user-1');

    expect(callsOf('from')).toEqual([['user_profiles'], ['meal_plans'], ['shopping_lists'], ['recetas_propias'], ['favorites'], ['user_consents'], ['push_subscriptions']]);
    expect(callsOf('select')).toEqual([['*'], ['*, meal_plan_recipes(*)'], ['*'], ['*'], ['*'], ['*'], ['id, created_at, last_used_at, endpoint']]);
    expect(callsOf('eq')).toEqual([['id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1']]);
    expect(exported).toEqual({ profile: null, mealPlans: [], shoppingLists: [], recetasPropias: [], favorites: [], consents: [], pushSubscriptions: [], recipeFeedback: [], recipeMarkHistory: [], noticeDeliveries: [] });
    // FRESCO-1109 (A8-PRIV-02): the cooked / discarded marks, through the privileged client, one user only.
    // FRESCO-1302: the archive of deleted weeks is closed to browser roles too.
    // FRESCO-1393: the weekly log of notices sent, closed to browser roles as well.
    expect(feedbackCallsOf('from')).toEqual([['recipe_user_feedback'], ['recipe_mark_history'], ['notice_deliveries']]);
    expect(feedbackCallsOf('select')).toEqual([['recipe_id, cocinada_at, descartada_at'], ['recipe_id, estado, fecha_inicio, created_at'], ['notice, channel, semana_iso, sent_at']]);
    expect(feedbackCallsOf('eq')).toEqual([['user_id', 'user-1'], ['user_id', 'user-1'], ['user_id', 'user-1']]);
  });

  test('returns the cooked / discarded marks of the user (FRESCO-1109)', async () => {
    const { client } = createMockClient({ data: null });
    const marks = [{ recipe_id: 'r_1', cocinada_at: '2026-11-01T10:00:00Z', descartada_at: null }];
    const { client: feedbackClient } = createMockClient({ data: marks });

    const exported = await readUserDataForExport({ client, feedbackClient }, 'user-1');

    expect(exported.recipeFeedback).toEqual(marks);
  });

  test('never selects the push encryption keys (FRESCO-910)', async () => {
    const { client, callsOf } = createMockClient({ data: null });

    await readUserDataForExport({ client, feedbackClient: client }, 'user-1');

    const selected = callsOf('select').flat().join(' ');
    expect(selected).not.toContain('p256dh');
    expect(selected).not.toMatch(/\bauth\b/);
  });

  test('throws when any read fails, so the route answers 500', async () => {
    let error: unknown;
    try {
      await readUserDataForExport({ client: createMockClient({ errorMessage: 'boom' }).client, feedbackClient: createMockClient({ data: null }).client }, 'user-1');
    }
    catch (caught) {
      error = caught;
    }

    expect(error).toBeDefined();
  });
});
