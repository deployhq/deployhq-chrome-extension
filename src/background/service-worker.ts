import { api } from '@/shared/api';
import { getCredentials, getSettings, CREDENTIALS_KEY, SETTINGS_KEY } from '@/shared/storage';
import { POLL_ALARM_NAME, BADGE_COLORS } from '@/shared/constants';
import type { DeploymentStatus, Project } from '@/shared/types';
import type { NotificationScope } from '@/shared/storage';

// The latest deployment seen per project, so we only notify about changes.
// Kept in session storage, not a module variable: Chrome stops this worker
// after ~30s idle, which is shorter than the poll interval, so in-memory state
// was lost before every poll and every result was announced again. Session
// storage survives the worker stopping and is cleared when the browser closes.
const SEEN_DEPLOYMENTS_KEY = 'deployhq_seen_deployments';

interface SeenDeployment {
  identifier: string;
  status: DeploymentStatus;
}

type SeenDeployments = Record<string, SeenDeployment>;

async function loadSeenDeployments(): Promise<SeenDeployments> {
  const result = await chrome.storage.session.get(SEEN_DEPLOYMENTS_KEY);
  return result[SEEN_DEPLOYMENTS_KEY] ?? {};
}

async function saveSeenDeployments(seen: SeenDeployments): Promise<void> {
  await chrome.storage.session.set({ [SEEN_DEPLOYMENTS_KEY]: seen });
}

let pollInFlight: Promise<void> | null = null;
let completedBadgeResetTimeout: ReturnType<typeof setTimeout> | undefined;

// Setup polling alarm on install
chrome.runtime.onInstalled.addListener(() => {
  setupPolling();
});

// Re-setup on startup
chrome.runtime.onStartup.addListener(() => {
  setupPolling();
});

// Install and startup are not the only times polling must (re)start: logging
// in, logging out and changing the poll interval all happen in the popup,
// which saves to storage. Other settings (theme, notification scope) are read
// on every poll and need no restart.
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  const credentialsChanged = CREDENTIALS_KEY in changes;
  const settingsChange = changes[SETTINGS_KEY];
  const intervalChanged =
    settingsChange !== undefined &&
    settingsChange.oldValue?.pollIntervalSeconds !== settingsChange.newValue?.pollIntervalSeconds;
  if (credentialsChanged) {
    // A different (or no) account: its projects' history doesn't apply.
    // Clear it before the first poll reads it.
    chrome.storage.session.remove(SEEN_DEPLOYMENTS_KEY).finally(() => setupPolling());
  } else if (intervalChanged) {
    setupPolling();
  }
});

// Handle alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === POLL_ALARM_NAME) {
    pollDeployments();
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'POLL_NOW') {
    pollDeployments().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message.type === 'REFRESH_SETTINGS') {
    setupPolling();
    sendResponse({ ok: true });
  }
  if (message.type === 'FIND_PROJECT') {
    findProjectForRepo(message.repoUrl).then((project) => sendResponse({ project }));
    return true;
  }
  if (message.type === 'OPEN_DEPLOY') {
    const popupUrl = chrome.runtime.getURL('popup.html');
    chrome.windows.create({
      url: popupUrl,
      type: 'popup',
      width: 400,
      height: 550,
    });
    sendResponse({ ok: true });
  }
});

async function setupPolling() {
  const creds = await getCredentials();
  if (!creds) {
    chrome.alarms.clear(POLL_ALARM_NAME);
    updateBadge('disconnected');
    return;
  }

  const settings = await getSettings();
  const intervalMinutes = Math.max(settings.pollIntervalSeconds / 60, 0.5); // Min 30s

  chrome.alarms.create(POLL_ALARM_NAME, {
    periodInMinutes: intervalMinutes,
  });

  // Initial poll
  pollDeployments();
}

// The alarm and setupPolling can both start a poll; overlapping polls would
// read the same seen-state and notify twice.
function pollDeployments(): Promise<void> {
  if (!pollInFlight) {
    pollInFlight = runPoll().finally(() => {
      pollInFlight = null;
    });
  }
  return pollInFlight;
}

async function runPoll() {
  const creds = await getCredentials();
  if (!creds) {
    updateBadge('disconnected');
    return;
  }

  try {
    const [projects, settings, seen] = await Promise.all([
      api.listProjects(),
      getSettings(),
      loadSeenDeployments(),
    ]);

    let hasRunning = false;
    let hasFailed = false;
    let sawCompleted = false;

    const projectsToCheck = selectProjectsToWatch(projects, settings.notificationScope);

    for (const project of projectsToCheck) {
      try {
        const deps = await api.listDeployments(project.permalink, 1);
        if (deps.records.length === 0) continue;

        const latest = deps.records[0];
        const previous = seen[project.permalink];

        if (latest.status === 'running' || latest.status === 'pending') {
          hasRunning = true;
        }
        if (latest.status === 'failed') {
          hasFailed = true;
        }

        // First time we see a project (new login, new browser session, or it
        // just became watched): record it silently rather than announcing
        // results that happened before we were watching. After that, notify
        // when a new deployment appears or the current one changes status.
        const changed =
          previous !== undefined &&
          (previous.identifier !== latest.identifier || previous.status !== latest.status);
        if (changed) {
          await notifyStatusChange(project.name, latest.status);
          if (latest.status === 'completed') {
            sawCompleted = true;
          }
        }

        seen[project.permalink] = { identifier: latest.identifier, status: latest.status };
      } catch {
        // Skip individual project errors
      }
    }

    // Forget projects no longer watched, so one that becomes watched again
    // is recorded silently instead of announcing what happened meanwhile.
    const watched = new Set(projectsToCheck.map((p) => p.permalink));
    for (const permalink of Object.keys(seen)) {
      if (!watched.has(permalink)) delete seen[permalink];
    }
    await saveSeenDeployments(seen);

    if (completedBadgeResetTimeout !== undefined) {
      clearTimeout(completedBadgeResetTimeout);
      completedBadgeResetTimeout = undefined;
    }

    // Update badge based on aggregate status
    if (hasRunning) {
      updateBadge('running');
    } else if (hasFailed) {
      updateBadge('failed');
    } else if (sawCompleted) {
      // Show green checkmark briefly then clear
      updateBadge('completed');
      completedBadgeResetTimeout = setTimeout(() => {
        updateBadge('ok');
        completedBadgeResetTimeout = undefined;
      }, 5000);
    } else {
      updateBadge('ok');
    }
  } catch {
    updateBadge('error');
  }
}

// Limits API calls per poll: one deployments request per watched project.
const MAX_WATCHED_PROJECTS = 10;

// Starred projects are always watched first, so they are never pushed out by
// the cap. "Starred only" falls back to all projects when nothing is starred,
// rather than silently watching nothing.
function selectProjectsToWatch(projects: Project[], scope: NotificationScope): Project[] {
  const starred = projects.filter((p) => p.starred);
  if (scope === 'starred' && starred.length > 0) {
    return starred.slice(0, MAX_WATCHED_PROJECTS);
  }
  const unstarred = projects.filter((p) => !p.starred);
  return [...starred, ...unstarred].slice(0, MAX_WATCHED_PROJECTS);
}

function updateBadge(state: 'ok' | 'running' | 'failed' | 'error' | 'disconnected' | 'completed') {
  switch (state) {
    case 'running':
      chrome.action.setBadgeText({ text: '▶' });
      chrome.action.setBadgeBackgroundColor({ color: BADGE_COLORS.running });
      break;
    case 'completed':
      chrome.action.setBadgeText({ text: '✓' });
      chrome.action.setBadgeBackgroundColor({ color: BADGE_COLORS.completed });
      break;
    case 'failed':
      chrome.action.setBadgeText({ text: '!' });
      chrome.action.setBadgeBackgroundColor({ color: BADGE_COLORS.failed });
      break;
    case 'error':
      chrome.action.setBadgeText({ text: '?' });
      chrome.action.setBadgeBackgroundColor({ color: BADGE_COLORS.error });
      break;
    case 'disconnected':
      chrome.action.setBadgeText({ text: '' });
      break;
    case 'ok':
    default:
      chrome.action.setBadgeText({ text: '' });
      break;
  }
}

async function findProjectForRepo(repoUrl: string) {
  try {
    const projects = await api.listProjects();
    const normalizedTarget = repoUrl
      .replace(/^https?:\/\//, '')
      .replace(/^git@/, '')
      .replace(/\.git$/, '')
      .replace('github.com:', 'github.com/')
      .replace('gitlab.com:', 'gitlab.com/')
      .replace('bitbucket.org:', 'bitbucket.org/')
      .toLowerCase()
      .replace(/\/$/, '');

    return projects.find((p) => {
      if (!p.repository?.url) return false;
      const normalized = p.repository.url
        .replace(/^https?:\/\//, '')
        .replace(/^git@/, '')
        .replace(/\.git$/, '')
        .replace('github.com:', 'github.com/')
        .replace('gitlab.com:', 'gitlab.com/')
        .replace('bitbucket.org:', 'bitbucket.org/')
        .toLowerCase()
        .replace(/\/$/, '');
      return normalized === normalizedTarget;
    }) ?? null;
  } catch {
    return null;
  }
}

async function notifyStatusChange(
  projectName: string,
  status: DeploymentStatus
) {
  const settings = await getSettings();
  if (!settings.notificationsEnabled) return;

  const titles: Record<string, string> = {
    completed: 'Deployment Completed',
    failed: 'Deployment Failed',
    running: 'Deployment Started',
  };

  const title = titles[status];
  if (!title) return;

  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title,
    message: `${projectName} - deployment ${status}`,
  });
}
