export const APP_NAME = 'Dental Case Monitor'
export const APP_SHORT_NAME = 'Case Monitor'
export const USERNAME_DOMAIN = '@casemonitor.app'

export const ROLES = {
  admin: 'admin',
  member: 'member',
}

export const COLLECTIONS = {
  members: 'members',
  patients: 'patients',
  cases: 'cases',
  settings: 'settings',
}

export const TITLES_SETTINGS_DOC = 'titles'

export const DEFAULT_TITLES = [
  'Restorative',
  'Endodontist',
  'Prosthodontist',
  'Pedodontist',
  'Surgeon',
  'Digital',
  'Orthodontist',
]

export const TITLE_LABELS = {
  Restorative: 'Restorative',
  Endodontist: 'Endodontics',
  Prosthodontist: 'Prosthodontics',
  Pedodontist: 'Pedodontics',
  Surgeon: 'Surgery',
  Digital: 'Digital',
  Orthodontist: 'Orthodontics',
}

export const CASE_STATUSES = [
  'Planned',
  'In treatment',
  'Awaiting lab',
  'Awaiting review',
  'Completed',
  'On hold',
]

export const TERMINAL_STATUSES = ['Completed']

export const PRIORITIES = ['Routine', 'Urgent']

export const SEXES = ['Female', 'Male']

export const STATUS_TONES = {
  Planned: 'neutral',
  'In treatment': 'info',
  'Awaiting lab': 'warning',
  'Awaiting review': 'purple',
  Completed: 'success',
  'On hold': 'muted',
}

export const PRIORITY_TONES = {
  Routine: 'neutral',
  Urgent: 'danger',
}

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/patients', label: 'Patients', icon: 'patients' },
  { to: '/cases', label: 'Cases', icon: 'cases' },
  { to: '/team', label: 'Team', icon: 'team', adminOnly: true },
]

export const PAGE_TITLES = {
  '/': 'Dashboard',
  '/patients': 'Patients',
  '/cases': 'Cases',
  '/team': 'Team',
}

export const DEMO_LIMITS = {
  maxNoteLength: 2000,
  maxPidLength: 60,
  maxNameLength: 80,
  maxUsernameLength: 32,
  minPasswordLength: 6,
}
