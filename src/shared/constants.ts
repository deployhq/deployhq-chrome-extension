export const POLL_ALARM_NAME = 'deployhq-poll';
export const DEFAULT_POLL_INTERVAL_MINUTES = 1;

export const DEPLOYHQ_DASHBOARD_URL = 'https://www.deployhq.com/app';

// Toolbar badge fills (white text), from the app design system's solid tones.
export const BADGE_COLORS = {
  running: '#066b84', // info solid
  completed: '#1e6639', // success-700 (white text needs ≥4.5:1)
  failed: '#e51515', // danger solid
  error: '#5d5d5d', // neutral
} as const;

export const STATUS_LABELS = {
  completed: 'Completed',
  failed: 'Failed',
  running: 'Running',
  pending: 'Pending',
  cancelled: 'Cancelled',
  preview_pending: 'Preview',
} as const;

export const PROTOCOL_LABELS: Record<string, string> = {
  ssh: 'SSH/SFTP',
  ftp: 'FTP',
  ftps: 'FTPS',
  s3: 'Amazon S3',
  rackspace: 'Rackspace',
  s3_compatible: 'S3 Compatible',
  shopify: 'Shopify',
  digital_ocean: 'DigitalOcean',
  shell: 'Shell',
  netlify: 'Netlify',
  heroku: 'Heroku',
  elastic_beanstalk: 'AWS EB',
};

export const EVENT_LABELS: Record<string, string> = {
  deploy_completed: 'Deploy Completed',
  deploy_failed: 'Deploy Failed',
  deploy_started: 'Deploy Started',
  deploy_running: 'Deploy Running',
  deploy_pending: 'Deploy Pending',
  deploy_queued: 'Deploy Queued',
  deploy_cancelled: 'Deploy Cancelled',
};

