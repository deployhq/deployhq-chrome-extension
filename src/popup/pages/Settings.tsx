import { useState, useEffect } from 'react';
import type { AppView } from '@/shared/types';
import { getSettings, saveSettings, clearCredentials, type Settings as SettingsType, type ThemePreference, type NotificationScope } from '@/shared/storage';
import { api } from '@/shared/api';

interface SettingsProps {
  onNavigate: (view: AppView) => void;
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
}

export default function Settings({ onNavigate, theme, onThemeChange }: SettingsProps) {
  const [settings, setSettings] = useState<SettingsType | null>(null);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const handleToggle = async (key: keyof SettingsType, value: boolean) => {
    if (!settings) return;
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await saveSettings({ [key]: value });
  };

  const handleScopeChange = async (value: NotificationScope) => {
    if (!settings) return;
    setSettings({ ...settings, notificationScope: value });
    await saveSettings({ notificationScope: value });
  };

  const handleLogout = async () => {
    await clearCredentials();
    api.clearCache();
    onNavigate({ type: 'login' });
  };

  if (!settings) return null;

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-sm font-bold text-fg">Settings</h2>

      <div className="space-y-3">
        <ToggleRow
          label="Desktop notifications"
          description="Get notified when deployments complete or fail"
          checked={settings.notificationsEnabled}
          onChange={(v) => handleToggle('notificationsEnabled', v)}
        />

        {settings.notificationsEnabled && (
          <div className="pl-12">
            <p className="text-xs font-medium text-fg mb-1">Notify me about</p>
            <div className="flex gap-1 bg-neutral-soft-strong rounded p-1">
              {(['all', 'starred'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={settings.notificationScope === option}
                  onClick={() => handleScopeChange(option)}
                  className={`flex-1 text-xs py-1.5 rounded font-medium transition-colors ${
                    settings.notificationScope === option
                      ? 'bg-accent text-accent-on'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {option === 'all' ? 'All projects' : 'Starred projects'}
                </button>
              ))}
            </div>
            <p className="text-xs text-fg-muted mt-1">
              {settings.notificationScope === 'starred'
                ? 'Star projects from the dashboard. If none are starred, all projects are used.'
                : 'Starred projects are checked first.'}
            </p>
          </div>
        )}

        <ToggleRow
          label="Git platform integration"
          description="Show deploy buttons on GitHub, GitLab, and Bitbucket"
          checked={settings.gitPlatformIntegration}
          onChange={(v) => handleToggle('gitPlatformIntegration', v)}
        />
      </div>

      <div className="pt-3 border-t border-line">
        <label className="block text-xs font-medium text-fg mb-1">
          Theme
        </label>
        <div className="flex gap-1 bg-neutral-soft-strong rounded p-1">
          {(['light', 'system', 'dark'] as const).map((option) => (
            <button
              key={option}
              onClick={() => onThemeChange(option)}
              className={`flex-1 text-xs py-1.5 rounded font-medium transition-colors ${
                theme === option
                  ? 'bg-accent text-accent-on'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              {option === 'light' && 'Light'}
              {option === 'dark' && 'Dark'}
              {option === 'system' && 'System'}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-line">
        <label className="block text-xs font-medium text-fg mb-1">
          Poll interval (seconds)
        </label>
        <select
          value={settings.pollIntervalSeconds}
          onChange={async (e) => {
            const val = Number(e.target.value);
            setSettings({ ...settings, pollIntervalSeconds: val });
            await saveSettings({ pollIntervalSeconds: val });
          }}
          className="w-full text-sm px-3 py-2 border border-line-control rounded focus:outline-none focus:border-focus focus:shadow-focus bg-surface text-fg"
        >
          <option value={30}>30 seconds</option>
          <option value={60}>1 minute</option>
          <option value={120}>2 minutes</option>
          <option value={300}>5 minutes</option>
        </select>
      </div>

      <div className="pt-3 border-t border-line">
        <button
          onClick={handleLogout}
          className="w-full text-sm text-danger-fg hover:bg-danger-soft font-medium py-2 border border-danger-border rounded transition-colors"
        >
          Disconnect account
        </button>
      </div>

      <p className="text-center text-xs text-fg-muted pt-2">
        DeployHQ Chrome Extension v{chrome.runtime.getManifest().version}
      </p>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <div className="pt-0.5">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
            checked ? 'bg-accent' : 'bg-line-control'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
              checked ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      <div>
        <p className="text-sm font-medium text-fg">{label}</p>
        <p className="text-xs text-fg-muted">{description}</p>
      </div>
    </label>
  );
}
