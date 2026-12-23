import { createContext, useContext } from 'react';
import type {
  AnimationSettings,
  DbEvent,
  DbPublishedGreeting,
  DbTemplate,
  EventDraft,
  HijriCalendarSettings,
  TypographyConfig,
  WebsiteSettings,
} from '../types/platform';

export type AdminTabId =
  | 'overview'
  | 'events'
  | 'links'
  | 'templates'
  | 'calendar'
  | 'design'
  | 'website'
  | 'admins';

export const ADMIN_TABS: ReadonlyArray<{ id: AdminTabId; label: string; shortLabel: string }> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'events', label: 'Events Library', shortLabel: 'Events' },
  { id: 'links', label: 'Publish & Links', shortLabel: 'Links' },
  { id: 'templates', label: 'Templates', shortLabel: 'Templates' },
  { id: 'calendar', label: 'Hijri Calendar', shortLabel: 'Calendar' },
  { id: 'design', label: 'Typography & Motion', shortLabel: 'Design' },
  { id: 'website', label: 'Website & Share', shortLabel: 'Website' },
  { id: 'admins', label: 'Admins', shortLabel: 'Admins' },
];

export interface AdminContextValue {
  sessionUserId: string;
  sessionEmail: string;
  events: DbEvent[];
  templates: DbTemplate[];
  links: DbPublishedGreeting[];
  website: WebsiteSettings;
  calendar: HijriCalendarSettings;
  typography: TypographyConfig;
  animation: AnimationSettings;
  loadingData: boolean;
  dataError: string | null;
  reloadAll: () => Promise<void>;
  reloadEvents: () => Promise<void>;
  reloadTemplates: () => Promise<void>;
  reloadLinks: () => Promise<void>;
  reloadSettings: () => Promise<void>;
  notify: (message: string, kind?: 'ok' | 'error' | 'info') => void;
  draftPrefill: EventDraft | null;
  setDraftPrefill: (draft: EventDraft | null) => void;
  setActiveTab: (tab: AdminTabId) => void;
  signOut: () => Promise<void>;
  recheckAccess: () => Promise<void>;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminContext provider');
  return ctx;
}
