/**
 * Optional Creative Specification Schema.
 * Every category is optional so a world only declares what it actually needs.
 * Nothing here assumes terrain, gravity, weather, monochrome rendering, or NPCs.
 */

export interface WorldIdentitySpec {
  id: string;
  name: string;
  concept: string;
  setting?: string;
  genre?: string;
  coreExperience?: string;
  references?: string[];
}

export interface WorldVisualDirectionSpec {
  colorPalette?: string[];
  artStyle?: string;
  architectureLanguage?: string;
  materials?: string[];
  lightingStyle?: string;
  renderingStyle?: string;
  environmentalEffects?: string[];
  fidelityTarget?: 'stylised' | 'photoreal' | 'mixed' | 'experimental';
}

export interface WorldEnvironmentSpec {
  geography?: string;
  terrainType?: 'none' | 'heightmap' | 'interior' | 'floating' | 'procedural' | 'custom';
  structures?: string[];
  weather?: string | null;
  climate?: string | null;
  timeOfDay?: string | null;
  environmentalBehaviour?: string[];
}

export interface WorldMovementSpec {
  perspective?: 'first-person' | 'third-person' | 'fixed' | 'orbital' | 'custom';
  mechanics?: string[];
  gravity?: 'standard' | 'low' | 'zero' | 'custom';
  traversal?: string[];
  interactionTypes?: string[];
  abilities?: string[];
}

export interface WorldBehaviourSpec {
  rules?: string[];
  timeProgression?: 'static' | 'realtime' | 'accelerated' | 'event-driven';
  simulationSystems?: string[];
  events?: string[];
}

export interface WorldCharacterSpec {
  id: string;
  name: string;
  role?: string;
  personality?: string;
  goals?: string[];
  scheduleSummary?: string;
  relationships?: Record<string, string>;
  knowledge?: string[];
}

export interface WorldNarrativeSpec {
  history?: string;
  backgroundEvents?: string[];
  discoverables?: string[];
  mysteries?: string[];
  environmentalStorytelling?: string[];
  consequences?: string[];
}

export interface WorldAudioSpec {
  ambient?: string[];
  environmental?: string[];
  music?: string[];
  positional?: string[];
  interactive?: string[];
}

export interface WorldCreativeSpec {
  schemaVersion: '1.0';
  identity: WorldIdentitySpec;
  visualDirection?: WorldVisualDirectionSpec;
  environment?: WorldEnvironmentSpec;
  movement?: WorldMovementSpec;
  behaviour?: WorldBehaviourSpec;
  characters?: WorldCharacterSpec[];
  narrative?: WorldNarrativeSpec;
  audio?: WorldAudioSpec;
}
