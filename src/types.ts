export type Tab = 'voice' | 'chat';

export type AgentStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';

export interface Message {
  id: string;
  role: 'user' | 'agent';
  text: string;
}
