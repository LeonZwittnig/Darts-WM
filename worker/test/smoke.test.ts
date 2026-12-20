import { describe, it, expect } from 'vitest';
import { ROUND_LABELS } from '../../shared/api';

describe('ROUND_LABELS', () => {
  it('nennt die Runden auf Deutsch', () => {
    expect(ROUND_LABELS.af).toBe('Achtelfinale');
    expect(ROUND_LABELS.r1).toBe('1. Runde');
  });
});
