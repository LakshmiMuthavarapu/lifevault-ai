import React from 'react';
import {
  Settings as SettingsIcon,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/useApp';

export const Settings: React.FC = () => {
  const { resetAllData, exportContacts } = useApp();

  const handleReset = () => {
    if (
      confirm(
        'Are you absolutely sure you want to wipe all local storage data and restore defaults? This action is irreversible.'
      )
    ) {
      resetAllData();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-brand-400" /> Vault Settings
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Manage core application configuration and reset your workspace.
        </p>
      </div>

      <div className="animate-fade-in space-y-6">
        <div className="glass-card p-6 border-rose-500/20 bg-rose-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-rose-300 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4.5 h-4.5" /> Danger Zone
            </h3>
            <p className="text-[11px] text-slate-400 leading-normal max-w-lg">
              Wiping data will clear all documents, assets, and emergency setup
              from your local vault storage. This cannot be undone.
            </p>
          </div>

          <button
            onClick={handleReset}
            className="btn-danger text-xs font-semibold shrink-0 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-white" />
            Reset All Vault Data
          </button>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-sm font-bold text-slate-200 mb-2">
            Export Contacts
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Upload your local emergency contacts to the server so admins can view
            them for support and verification.
          </p>

          <div className="flex gap-2">
            <button
              onClick={async () => {
                try {
                  const res = await exportContacts();

                  if (res.success) {
                    alert('Contacts uploaded successfully');
                  } else {
                    alert('Upload failed: ' + (res.error || 'Unknown error'));
                  }
                } catch (e) {
                  const errorMessage =
                    e instanceof Error ? e.message : 'Unknown error';
                  alert('Upload failed: ' + errorMessage);
                }
              }}
              className="btn-primary"
            >
              Upload Contacts to Server
            </button>

            <button
              onClick={() => {
                alert('Use "Upload Contacts to Server" to export contacts.');
              }}
              className="btn-secondary"
            >
              Instructions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};