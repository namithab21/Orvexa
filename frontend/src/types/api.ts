export type LanguageCode = 'en' | 'kn' | 'hi';
export type RiskLevel = 'LOW' | 'SUSPICIOUS' | 'HIGH RISK' | 'CRITICAL';
export type ClassificationStatus = 'low_risk' | 'suspicious' | 'likely_fraudulent' | 'requires_verification';

export interface LanguageDetectionResult {
  primary_code: string;
  primary_name: string;
  is_mixed: boolean;
  detected_languages: string[];
  scripts_detected: string[];
  confidence: number;
}

export interface ManipulationStrategyResult {
  id: string;
  name: string;
  localized_name: string;
  detected: boolean;
  evidence: string[];
  explanation: string;
  why_dangerous: string;
}

export interface RiskFactor {
  factor: string;
  points: number;
  detail: string;
}

export interface LocalizedSafetyContent {
  language: LanguageCode;
  category_label: string;
  risk_headline: string;
  explanation: string;
  voice_script: string;
  immediate_actions: string[];
  avoid_actions: string[];
  reporting_guidance: string;
  tactics_localized: Record<string, { name: string; explanation: string; why_dangerous: string }>;
}

export interface ConfidenceAndLimitations {
  confidence_level: 'low' | 'moderate' | 'high';
  confidence_score: number;
  note: string;
  limitations: string[];
  requires_independent_verification: boolean;
}

export interface FraudAnalysisResponse {
  analysis_id: string;
  created_at: string;
  input_mode: 'text' | 'image' | 'audio';
  original_text: string;
  detected_language: LanguageDetectionResult;
  output_language: LanguageCode;
  fraud_category: string;
  fraud_category_label: string;
  secondary_categories: string[];
  risk_level: RiskLevel;
  risk_score: number;
  classification_status: ClassificationStatus;
  risk_factors: RiskFactor[];
  manipulation_strategies: ManipulationStrategyResult[];
  evidence_excerpts: string[];
  explanation: string;
  immediate_actions: string[];
  avoid_actions: string[];
  reporting_guidance: string;
  voice_script: string;
  localized_content: Record<string, LocalizedSafetyContent>;
  confidence_and_limitations: ConfidenceAndLimitations;
  ai_provider_used: string;
  kb_version: string;
}

export interface ImageAnalysisResponse extends FraudAnalysisResponse {
  image_format: string;
  image_dimensions: number[];
  ocr_source: string;
}

export interface AudioAnalysisResponse {
  transcription_available: boolean;
  transcription_provider: string;
  audio_format: string;
  audio_size_bytes: number;
  duration_seconds: number | null;
  transcript: string;
  message: string;
  analysis: FraudAnalysisResponse | null;
}

export interface AnalysisHistoryItem {
  analysis_id: string;
  created_at: string;
  input_mode: string;
  message_preview: string;
  detected_language: string;
  output_language: string;
  fraud_category: string;
  fraud_category_label: string;
  risk_level: RiskLevel;
  risk_score: number;
  classification_status: string;
  manipulation_count: number;
  user_feedback?: string | null;
}

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  workflow?: string | null;
}

export interface AssistantChatResponse {
  session_id: string;
  language: LanguageCode;
  detected_scenario: string;
  is_emergency: boolean;
  reply: string;
  voice_script: string;
  immediate_steps: string[];
  quick_suggestions: string[];
  helpline_number: string;
  portal_url: string;
  history: AssistantMessage[];
}

export interface PreferencesResponse {
  preferred_language: LanguageCode;
  voice_enabled: boolean;
  theme: 'dark' | 'light';
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_analyses: number;
  high_or_critical_count: number;
  suspicious_count: number;
  low_risk_count: number;
  average_risk_score: number;
  category_distribution: { name: string; count: number }[];
  risk_distribution: { level: string; count: number }[];
  language_distribution: { language: string; code: string; count: number }[];
  recent_analyses: AnalysisHistoryItem[];
}

export interface ExampleMessage {
  id: string;
  language: LanguageCode;
  category: string;
  title: string;
  text: string;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  database_connected: boolean;
  ollama_enabled: boolean;
  ollama_available: boolean;
  ml_classifier_enabled: boolean;
  kb_version: string;
}

