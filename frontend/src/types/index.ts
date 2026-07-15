export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface Document {
  id: number;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  upload_date: string;
  is_processed: boolean;
  chunk_count: number;
  page_count: number;
}

export interface DocumentListResponse {
  documents: Document[];
  total: number;
}

export interface ChatSession {
  id: number;
  title: string;
  created_at: string;
}

export interface SourceCitation {
  document_id: number | null;
  document_name: string;
  chunk_text: string;
  score: number;
}

export interface Message {
  id: number;
  sender: 'user' | 'ai';
  content: string;
  sources: SourceCitation[] | null;
  timestamp: string;
}

export interface ChatResponse {
  response: string;
  sources: SourceCitation[];
}

export interface SearchResult {
  document_id: number;
  document_name: string;
  chunk_text: string;
  score: number;
  page_info: string | null;
}

export interface SearchResponse {
  results: SearchResult[];
  query: string;
}

export interface SummaryResponse {
  summary: string;
  summary_type: string;
  document_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}
