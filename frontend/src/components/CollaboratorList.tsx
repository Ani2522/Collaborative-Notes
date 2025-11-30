import React from "react";
import type { Collaborator } from "../store/slices/realtimeSlice";
import CollaboratorAvatar from "./CollaboratorAvatar";

interface CollaboratorListProps {
  collaborators: Collaborator[];
  currentUserId?: string;
}

export default function CollaboratorList({ collaborators, currentUserId }: CollaboratorListProps) {
  const otherCollaborators = collaborators.filter((c) => c.userId !== currentUserId);

  if (collaborators.length === 0) {
    return (
      <div className="text-center py-6 text-gray-500">
        <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        <p className="text-sm">No one else is editing</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3 flex items-center gap-2">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse-slow"></div>
        {collaborators.length} {collaborators.length === 1 ? "person" : "people"} editing
      </div>
      <div className="space-y-2">
        {collaborators.map((collaborator) => (
          <div 
            key={collaborator.socketId} 
            className="flex items-center gap-3 p-3 glass rounded-xl border border-white/20 hover:bg-white/90 transition-all"
          >
            <CollaboratorAvatar collaborator={collaborator} size="sm" />
            <div className="flex-1 min-w-0">
              <span className="text-sm font-medium text-gray-800 block truncate">
                {collaborator.userId === currentUserId ? "You" : collaborator.userName}
              </span>
              {collaborator.isTyping && (
                <span className="text-xs text-blue-600 italic flex items-center gap-1">
                  <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  typing...
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

