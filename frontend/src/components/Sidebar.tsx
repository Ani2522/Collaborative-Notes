import React from "react";
import type { Note } from "../store/slices/notesSlice";

export default function Sidebar({ notes, onOpen }: { notes: Note[]; onOpen: (id: string) => void }) {
  return (
    <aside className="w-72 glass rounded-2xl p-6 shadow-xl h-[calc(100vh-8rem)] overflow-hidden flex flex-col">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200/50">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <div>
          <h3 className="font-bold text-lg text-gray-800">Quick Access</h3>
          <p className="text-xs text-gray-500">{notes.length} notes</p>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {notes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm">No notes yet</p>
          </div>
        ) : (
          notes.map((n) => (
            <div 
              key={n._id} 
              className="p-4 bg-white/60 hover:bg-white/90 rounded-xl cursor-pointer transition-all card-hover border border-gray-200/50 group"
              onClick={() => onOpen(n._id)}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="font-semibold text-gray-800 group-hover:text-blue-600 transition-colors truncate flex-1">
                  {n.title || "Untitled"}
                </div>
                <div className="w-2 h-2 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1.5"></div>
              </div>
              <div className="text-xs text-gray-500 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {n.updatedAt ? new Date(n.updatedAt).toLocaleDateString() : "Just now"}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
