import type { Project } from '@/shared/types';

// DM Sans is registered under its own family name so it never clashes with a
// "DM Sans" the host page may define. Font files are web_accessible_resources.
const FONT_FAMILY = 'DeployHQ DM Sans';
const fontFace = (file: string, weight: number) => `
@font-face {
  font-family: "${FONT_FAMILY}";
  src: url("${chrome.runtime.getURL(`fonts/${file}`)}") format("woff2");
  font-weight: ${weight};
  font-style: normal;
  font-display: swap;
}`;

// Inject styles programmatically (avoids @crxjs/vite-plugin CSS manifest bug).
// Colours, radius and shadows follow the DeployHQ app design system.
const STYLES = `
${fontFace('DMSans-Regular.woff2', 400)}
${fontFace('DMSans-Medium.woff2', 500)}
${fontFace('DMSans-Bold.woff2', 700)}
.deployhq-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 500;
  font-family: "${FONT_FAMILY}", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  color: #ffffff;
  background-color: #5740cf;
  border: 1px solid #5740cf;
  border-radius: 3px;
  cursor: pointer;
  line-height: 20px;
  white-space: nowrap;
  transition: background-color 120ms cubic-bezier(0.2, 0, 0, 1), border-color 120ms cubic-bezier(0.2, 0, 0, 1);
  text-decoration: none;
}
.deployhq-btn:hover {
  background-color: #4f3fa2;
  border-color: #4f3fa2;
}
.deployhq-btn:active {
  background-color: #4b25bb;
  border-color: #4b25bb;
}
/* Solid ring with a white gap: >=3:1 on light and dark host pages, and kept in
   forced-colors mode (which drops box-shadow but paints outlines). */
.deployhq-btn:focus-visible {
  outline: 2px solid #5740cf;
  outline-offset: 2px;
  box-shadow: 0 0 0 2px #ffffff;
}
/* Opaque surface so text and border keep their contrast on dark host themes. */
.deployhq-btn--secondary {
  background-color: #ffffff;
  color: #5740cf;
  border: 1px solid #5740cf;
}
.deployhq-btn--secondary:hover {
  background-color: #f3f1ff;
  border-color: #5740cf;
}
.deployhq-btn--secondary:active {
  background-color: #e4dfff;
  border-color: #4b25bb;
}
.deployhq-btn svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.deployhq-toast {
  position: fixed;
  bottom: 20px;
  right: 20px;
  padding: 12px 16px;
  background: #150547;
  color: #ffffff;
  border-radius: 8px;
  font-size: 14px;
  line-height: 22px;
  font-family: "${FONT_FAMILY}", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  z-index: 99999;
  box-shadow: 0 10px 30px rgba(15, 8, 38, 0.08), 0 2px 6px rgba(15, 8, 38, 0.04);
  animation: deployhq-slide-in 0.3s cubic-bezier(0.2, 0, 0, 1);
}
.deployhq-toast--success {
  background: #40cf9f;
  color: #150547;
}
.deployhq-toast--error {
  background: #e51515;
}
@keyframes deployhq-slide-in {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
`;

function injectStyles() {
  if (document.getElementById('deployhq-injected-styles')) return;
  const style = document.createElement('style');
  style.id = 'deployhq-injected-styles';
  style.textContent = STYLES;
  document.head.appendChild(style);
}

injectStyles();

const DEPLOY_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/></svg>`;

const LINK_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>`;

export function createDeployButton(onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'deployhq-btn';
  btn.innerHTML = `${DEPLOY_ICON_SVG} Deploy with DeployHQ`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  });
  return btn;
}

export interface ConnectButtonOptions {
  platform?: 'github' | 'gitlab' | 'bitbucket';
  repoOwner?: string;
  repoName?: string;
}

export async function createConnectButton(options?: ConnectButtonOptions): Promise<HTMLAnchorElement> {
  const creds = await chrome.storage.local.get('deployhq_credentials');
  const subdomain = creds.deployhq_credentials?.accountSubdomain ?? 'app';
  const link = document.createElement('a');
  link.className = 'deployhq-btn deployhq-btn--secondary';
  link.innerHTML = `${LINK_ICON_SVG} Connect to DeployHQ`;

  const url = new URL(`https://${subdomain}.deployhq.com/projects/new`);
  if (options?.repoName) {
    url.searchParams.set('name', options.repoName);
  }
  if (options?.platform) {
    url.searchParams.set('scm', options.platform);
  }
  if (options?.repoOwner && options?.repoName) {
    url.searchParams.set('repo', `${options.repoOwner}/${options.repoName}`);
  }

  link.href = url.toString();
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

export function showToast(message: string, type: 'success' | 'error' = 'success') {
  // Remove existing toasts
  document.querySelectorAll('.deployhq-toast').forEach((el) => el.remove());

  const toast = document.createElement('div');
  toast.className = `deployhq-toast deployhq-toast--${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 4000);
}

export function normalizeRepoUrl(url: string): string {
  return url
    .replace(/^https?:\/\//, '')
    .replace(/^git@/, '')
    .replace(/\.git$/, '')
    .replace('github.com:', 'github.com/')
    .replace('gitlab.com:', 'gitlab.com/')
    .replace('bitbucket.org:', 'bitbucket.org/')
    .toLowerCase()
    .replace(/\/$/, '');
}

export async function findMatchingProject(repoUrl: string): Promise<Project | null> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'FIND_PROJECT', repoUrl });
    return response?.project ?? null;
  } catch {
    return null;
  }
}

export function openExtensionPopup(permalink: string, branch?: string, revision?: string) {
  // Send message to background to open popup with deploy form
  chrome.runtime.sendMessage({
    type: 'OPEN_DEPLOY',
    permalink,
    branch,
    revision,
  });

  // Store deploy intent so popup can read it
  chrome.storage.local.set({
    deployhq_deploy_intent: {
      permalink,
      branch,
      revision,
      timestamp: Date.now(),
    },
  });
}
