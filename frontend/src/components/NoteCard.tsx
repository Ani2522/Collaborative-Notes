import React from "react";
import type { Note } from "../store/slices/notesSlice";

interface NoteCardProps {
  note: Note;
  onOpen: (id: string) => void;
  onOpenCanvas?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function NoteCard({ note, onOpen, onOpenCanvas, onDelete }: NoteCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete && confirm("Are you sure you want to delete this note?")) {
      onDelete(note._id);
    }
  };

  // Strip HTML tags for preview
  const getPreview = (content: string) => {
    if (!content) return "";
    // Check if it's a canvas (base64 image)
    if (content.startsWith("data:image")) {
      return "[Canvas Drawing]";
    }
    const div = document.createElement("div");
    div.innerHTML = content;
    return div.textContent || div.innerText || "";
  };

  const isCanvas = note.content?.startsWith("data:image");

  const handleCardClick = () => {
    // If it's a canvas note, open canvas editor; otherwise open regular editor
    if (isCanvas && onOpenCanvas) {
      onOpenCanvas(note._id);
    } else {
      onOpen(note._id);
    }
  };

  return (
    <div
      className="glass rounded-2xl p-6 cursor-pointer card-hover border border-white/20 relative overflow-hidden group"
      onClick={handleCardClick}
    >
      {/* Gradient accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-xl text-gray-800 truncate mb-1 group-hover:text-blue-600 transition-colors">
            {note.title || "Untitled"}
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {note.updatedAt ? new Date(note.updatedAt).toLocaleDateString() : "Just now"}
          </div>
        </div>
        {onDelete && (
          <button
            onClick={handleDelete}
            className="ml-3 w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
            title="Delete note"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>
      
      {isCanvas && note.content ? (
        <div className="mb-4 rounded-xl overflow-hidden border border-gray-200/50 bg-gray-50">
          <img
            src={note.content}
            alt="Canvas preview"
            className="w-full h-40 object-contain"
          />
        </div>
      ) : (
        <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed">
          {getPreview(note.content || "").slice(0, 150) || (
            <span className="text-gray-400 italic">No content yet</span>
          )}
        </p>
      )}
      
      <div className="flex justify-between items-center pt-4 border-t border-gray-200/50">
        <div className="flex items-center gap-2">
          {note.tags && note.tags.length > 0 && (
            <div className="flex gap-1">
              {note.tags.slice(0, 2).map((tag) => (
                <span key={tag} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-xs font-medium">
                  {tag}
                </span>
              ))}
              {note.tags.length > 2 && (
                <span className="px-2 py-0.5 text-gray-500 text-xs">+{note.tags.length - 2}</span>
              )}
            </div>
          )}
        </div>
        {isCanvas && onOpenCanvas && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenCanvas(note._id);
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-xs font-semibold hover:shadow-md transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            Canvas
          </button>
        )}
      </div>
    </div>
  );
}

