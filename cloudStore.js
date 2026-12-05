import { supabase } from './supabaseClient.js';
import { validateState } from './model.mjs';

const TABLE = 'orbit_user_state';

function validateRow(row) {
  if (!Number.isSafeInteger(row.revision) || row.revision < 0) {
    throw new Error('Orbit received an invalid cloud revision.');
  }

  return {
    ...row,
    state: validateState(row.state),
  };
}

export async function loadOrbitState(userId) {
  const { data, error } = await supabase
    .from(TABLE)
    .select('state, revision, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  return data ? validateRow(data) : null;
}

export async function saveOrbitState(userId, state, revision) {
  validateState(state);

  // No existing cloud row: create it without replacing anything.
  if (revision === null) {
    const { data, error } = await supabase
      .from(TABLE)
      .insert({
        user_id: userId,
        state,
      })
      .select('state, revision, updated_at')
      .single();

    if (error) throw error;

    return validateRow(data);
  }

  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw new Error('Load your cloud roadmap before saving.');
  }

  // Update only if another device hasn't changed this revision.
  const { data, error } = await supabase
    .from(TABLE)
    .update({ state })
    .eq('user_id', userId)
    .eq('revision', revision)
    .select('state, revision, updated_at')
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    const conflict = new Error(
      'Your cloud roadmap changed on another device. ' +
      'Keep a backup of this device’s changes before reloading.'
    );

    conflict.code = 'ORBIT_CONFLICT';
    throw conflict;
  }

  return validateRow(data);
}