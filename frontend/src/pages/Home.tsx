import React, { useEffect, useState, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { fetchNotes } from "../api/notesApi";
import { setNotes, addNote, removeNote } from "../store/slices/notesSlice";
import Sidebar from "../components/Sidebar";
import NoteCard from "../components/NoteCard";
import TemplatesModal from "../components/TemplatesModal";
import { createNoteApi, deleteNoteApi } from "../api/notesApi";
import { useNavigate } from "react-router-dom";

export default function Home() {
  const dispatch = useAppDispatch();
  const notes = useAppSelector((s) => s.notes.list);
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const loadNotes = async () => {
      try {
        const params: any = {};
        if (searchQuery.trim()) params.search = searchQuery;
        if (selectedTags.length > 0) params.tags = selectedTags.join(',');
        if (showArchived) params.isArchived = "true";
        
        const queryString = new URLSearchParams(params).toString();
        const data = await fetchNotes(queryString ? `?${queryString}` : "");
        dispatch(setNotes(data));
      } catch (err) {
        console.error(err);
      }
    };

    loadNotes();
  }, [dispatch, searchQuery, selectedTags, showArchived]);

  const createNote = async () => {
    try {
      const note = await createNoteApi({ title: "Untitled", content: "" });
      dispatch(addNote(note));
      navigate(`/notes/${note._id}`);
    } catch (err) {
      console.error("Failed to create note:", err);
    }
  };

  const createCanvasNote = async () => {
    try {
      const note = await createNoteApi({ title: "Canvas Note", content: "" });
      dispatch(addNote(note));
      navigate(`/canvas/${note._id}`);
    } catch (err) {
      console.error("Failed to create canvas note:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNoteApi(id);
      dispatch(removeNote(id));
    } catch (err) {
      console.error("Failed to delete note:", err);
      alert("Failed to delete note");
    }
  };

  const open = (id: string) => navigate(`/notes/${id}`);
  const openCanvas = (id: string) => navigate(`/canvas/${id}`);

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    try {
      const params: any = {};
      if (searchQuery.trim()) params.search = searchQuery;
      if (selectedTags.length > 0) params.tags = selectedTags.join(',');
      if (showArchived) params.isArchived = "true";
      
      const queryString = new URLSearchParams(params).toString();
      const data = await fetchNotes(queryString ? `?${queryString}` : "");
      dispatch(setNotes(data));
    } catch (err) {
      console.error("Failed to refresh notes:", err);
      // Don't show alert for auto-refresh failures, only log
      if (document.hasFocus()) {
        console.warn("Auto-refresh failed:", err);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [searchQuery, selectedTags, showArchived, dispatch, isRefreshing]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        handleRefresh();
      }
    }, 3000);

    return () => clearInterval(intervalId);
  }, [handleRefresh]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-screen p-6">
      <Sidebar notes={notes} onOpen={open} />

      <div className="flex-1">
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Your Notes</h1>
            <p className="text-gray-200 text-sm">Organize and collaborate on your ideas</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 glass hover:bg-white/90 text-gray-700 px-5 py-2.5 rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh notes"
            >
              {isRefreshing ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              )}
              Refresh
            </button>
            <button
              onClick={() => setShowTemplates(true)}
              className="flex items-center gap-2 glass hover:bg-white/90 text-gray-700 px-5 py-2.5 rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 font-medium text-sm"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Templates
            </button>
            <button
              onClick={createCanvasNote}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-5 py-2.5 rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 font-medium text-sm"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Canvas
            </button>
            <button
              onClick={createNote}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-2.5 rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 font-semibold text-sm"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Note
            </button>
          </div>
        </div>

        <div className="mb-6 space-y-4">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 glass border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-gray-700 placeholder-gray-400"
              />
            </div>
            <button
              onClick={() => setShowArchived(!showArchived)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl transition-all font-medium text-sm ${
                showArchived 
                  ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg" 
                  : "glass text-gray-700 hover:bg-white/90"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
              {showArchived ? "Archived" : "Archive"}
            </button>
          </div>
          
          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="px-4 py-1.5 bg-white/90 backdrop-blur-sm text-blue-700 rounded-full text-sm flex items-center gap-2 shadow-md font-medium"
                >
                  {tag}
                  <button
                    onClick={() => setSelectedTags(selectedTags.filter((t) => t !== tag))}
                    className="hover:text-blue-900 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {notes.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center shadow-xl">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-purple-400 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              {searchQuery ? "No notes match your search" : "No notes yet"}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchQuery ? "Try a different search term" : "Create your first note to get started!"}
            </p>
            {!searchQuery && (
              <button
                onClick={createNote}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5"
              >
                Create Your First Note
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map((note) => (
              <NoteCard key={note._id} note={note} onOpen={open} onOpenCanvas={openCanvas} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      {showTemplates && <TemplatesModal onClose={() => setShowTemplates(false)} />}
    </div>
  );
}
