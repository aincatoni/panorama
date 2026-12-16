export interface HapticsPort {
  selection(): Promise<void>;
  impact(style?: 'light' | 'medium' | 'heavy'): Promise<void>;
  notify(type: 'success' | 'warning' | 'error'): Promise<void>;
}
