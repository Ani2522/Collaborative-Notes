import React from "react";

interface AutoSaveIndicatorProps {
  saving: boolean;
  lastSaved?: Date | null;
}

export default function AutoSaveIndicator({ saving, lastSaved }: AutoSaveIndicatorProps) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {saving ? (
        <div className="flex items-center gap-2 text-blue-600">
          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="font-medium">Saving...</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-green-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="font-medium">
            {lastSaved ? `Saved at ${new Date(lastSaved).toLocaleTimeString()}` : "All changes saved"}
          </span>
        </div>
      )}
    </div>
  );
}

