export type VoiceMode = 'te-en' | 'te' | 'en';

export interface VoiceSettings {
  mode: VoiceMode;
  muted: boolean;
  rate: number;
  includeClassicCall: boolean;
  preferredTeluguVoiceURI: string;
  preferredEnglishVoiceURI: string;
}

export interface AvailableVoice {
  uri: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface NumberNameEntry {
  number: number;
  english: string;
  telugu: string;
  teluguTranslit: string;
  classicCall: string;
}
