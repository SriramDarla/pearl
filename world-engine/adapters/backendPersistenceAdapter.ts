/**
 * Optional async persistence adapter contract for future FastAPI + SQLite + LLM integration.
 * Not instantiated by default — zero background requests or token cost when idle.
 */
import type { WorldLifecycleState } from '../core/engineTypes';

export interface BackendPersistenceAdapter {
  loadWorldState(worldId: string): Promise<WorldLifecycleState | null>;
  saveWorldState(state: WorldLifecycleState): Promise<void>;
  queryAgentDialogue?(input: {
    worldId: string;
    characterId: string;
    message: string;
    context?: Record<string, unknown>;
  }): Promise<{ reply: string; mood?: string }>;
}
