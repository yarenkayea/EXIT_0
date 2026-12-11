export interface ChoiceCriteria {
  safety: number;
  information_gain: number;
  resource_preservation: number;
  group_cohesion: number;
  time_efficiency: number;
  threat_exposure: number;
  [key: string]: number;
}

export interface Choice {
  id: string;
  scene_id: string;
  label: string;
  description?: string;
  next_scene_id?: string;
  order_index: number;
  criteria?: ChoiceCriteria;
  is_available: boolean;
  lock_reason?: string;
  payoff_matrix?: Record<string, number>;
  state_probabilities?: Record<string, number>;
}

export interface Scene {
  id: string;
  chapter: number;
  title: string;
  subtitle?: string;
  narrative: string;
  speaker?: string;
  zone: string;
  background_key: string;
  scene_type: 'DECISION' | 'NARRATIVE' | 'ENDING';
  decision_method: 'TOPSIS' | 'HURWICZ' | 'EXPECTED_VALUE' | 'NARRATIVE' | 'FINAL_TOPSIS';
  is_ending: boolean;
  choices: Choice[];
}

export interface CharacterState {
  character_id: string;
  code: string;
  name: string;
  role?: string;
  alive: boolean;
  health: number;
  stress: number;
  trust: number;
  injured: boolean;
  separated: boolean;
  residual_risk: number;
}

export interface InventoryItem {
  code: string;
  name: string;
  description?: string;
  quantity: number;
}

export interface EvidenceItem {
  code: string;
  title: string;
  description?: string;
  discovered_at_scene?: string;
}

export interface GameSession {
  id: string;
  player_name: string;
  current_scene_id: string;
  health: number;
  stress: number;
  energy: number;
  resources: number;
  information: number;
  group_cohesion: number;
  zone_stability: number;
  time_remaining_minutes: number;
  risk_attitude_alpha: number;
  status: 'ACTIVE' | 'GAME_OVER' | 'COMPLETED';
  ending_id?: string;
  bayes_posterior: Record<string, number>;
  characters: CharacterState[];
  items: InventoryItem[];
  evidence: EvidenceItem[];
  flags: Record<string, string>;
}

export interface DecisionRankItem {
  choice_id: string;
  label: string;
  score: number;
  rank: number;
  best_payoff?: number;
  worst_payoff?: number;
}

export interface DecisionExplanation {
  summary: string;
  advantages: string[];
  disadvantages: string[];
  criteria_weights: Record<string, number>;
}

export interface AnalysisResponse {
  scene_id: string;
  method: string;
  model_confidence: number;
  recommended_choice_id: string;
  recommended_choice_label: string;
  ranking: DecisionRankItem[];
  explanation: DecisionExplanation;
  dynamic_notice?: string | null;
  details?: Record<string, any>;
}

export interface DecisionResponse {
  success: boolean;
  choice_outcome?: string;
  session_state: GameSession;
  next_scene: Scene;
  followed_recommendation: boolean;
  regret?: number;
}

export interface DecisionLog {
  id: number;
  session_id: string;
  scene_id: string;
  scene_title?: string;
  selected_choice_id: string;
  recommended_choice_id?: string;
  method_used: string;
  selected_score?: number;
  recommended_score?: number;
  regret?: number;
  followed_recommendation: boolean;
  ranking: DecisionRankItem[];
  explanation: DecisionExplanation;
  state_before: Record<string, any>;
  state_after: Record<string, any>;
  created_at: string;
}

export interface WhatIfResponse {
  decision_log_id: number;
  scene_id: string;
  actual_choice_id: string;
  actual_choice_label: string;
  actual_score?: number;
  actual_state_after: Record<string, any>;
  counterfactual_choice_id: string;
  counterfactual_choice_label: string;
  counterfactual_score?: number;
  counterfactual_state_after: Record<string, any>;
  hypothetical_next_scene_id?: string;
  stat_differences: Record<string, number>;
  analysis_comparison: string;
}

export interface SensitivityResponse {
  scene_id: string;
  original_ranking: DecisionRankItem[];
  modified_ranking: DecisionRankItem[];
  original_recommendation: string;
  new_recommendation: string;
  recommendation_changed: boolean;
  normalized_modified_weights?: Record<string, number>;
  explanation: string;
}

/** Detailed narrative ending summary from backend calculate_final_outcome(). */
export interface FinalOutcomeCharacter {
  code: string;
  name: string;
  alive: boolean;
  injured: boolean;
  separated: boolean;
  physically_evacuated: boolean | null;
  consciousness_preserved: boolean | null;
}

export interface FinalOutcome {
  ending_id: string | null;
  total_participants: number;
  total_companions: number;
  living_companions: number;
  injured_companions: number;
  separated_companions: number;
  physical_evacuated_count: number | null;
  physical_evacuated_min: number;
  physical_evacuated_max: number;
  not_evacuated_count: number | null;
  simulation_retained_count: number | null;
  consciousness_preserved_count: number | null;
  irreversibly_lost_count: number | null;
  official_records_missing_count: number | null;
  physical_outcome_unknown_count: number;
  identity_integrity: string;
  characters: FinalOutcomeCharacter[];
  player: { name: string; physically_evacuated: boolean | null };
  decision_consequences: string[];
  notes: string[];
  source: string;
}

export interface RouteSimulationOption {
  decision_log_id: number;
  step: number;
  scene: string;
  selected: string;
  alternatives: { id: string; label: string }[];
}

export interface RouteSummary {
  ending_title: string;
  time_remaining_minutes: number;
  physical_evacuated_count: number | null;
  physical_evacuated_min: number;
  total_participants: number;
}

export interface RouteSimulationResult {
  actual: RouteSummary;
  alternative: RouteSummary;
  steps: RouteFrame[];
}

export interface RouteFrame {
  scene: string;
  background_key: string | null;
  choice: string | null;
  time_remaining_minutes: number;
  health: number;
  group_cohesion: number;
  living_companions: number;
  total_companions: number;
  characters?: { code: string; name: string; alive: boolean; injured: boolean; separated: boolean; stress?: number }[];
}

export interface FinalReportResponse {
  session_id: string;
  player_name: string;
  status: string;
  ending_id?: string;
  ending_title?: string;
  ending_description?: string;
  total_decisions: number;
  recommendations_followed: number;
  recommendations_rejected: number;
  dss_adherence_percentage: number;
  average_regret: number;
  highest_regret_decision?: Record<string, any>;
  surviving_characters_count: number;
  separated_characters_count: number;
  total_characters_count: number;
  final_outcome?: FinalOutcome | null;
  evidence_collected_count: number;
  final_stats: Record<string, number>;
  method_usage_counts: Record<string, number>;
  bayes_final_posterior: Record<string, number>;
  decision_timeline: Array<{
    step: number;
    scene_id: string;
    method: string;
    selected_choice: string;
    recommended_choice: string;
    followed: boolean;
    regret: number;
  }>;
  academic_disclaimer: string;
}
