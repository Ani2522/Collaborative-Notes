import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setActive, updateActiveContent, updateNoteFromServer } from "../store/slices/notesSlice";
import { setTyping, updateCursor } from "../store/slices/realtimeSlice";
import { socket } from "../sockets/socket";
import { fetchNote, updateNoteApi } from "../api/notesApi";
import AutoSaveIndicator from "../components/AutoSaveIndicator";
import CollaboratorList from "../components/CollaboratorList";
import VersionHistory from "../components/VersionHistory";
import ShareModal from "../components/ShareModal";
import CommentsPanel from "../components/CommentsPanel";
import ActivityFeed from "../components/ActivityFeed";
import CanvasDrawingModal from "../components/CanvasDrawingModal";
import { logger } from "../utils/logger";
import { contentPersistenceLogger } from "../utils/contentPersistenceLogger";

const EMPTY_ARRAY: never[] = [];
const EMPTY_OBJECT: Record<string, never> = {};

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const active = useAppSelector((s) => s.notes.active);
  const user = useAppSelector((s) => s.auth.user);
  
  // Memoize selectors to prevent unnecessary rerenders
  const collaboratorsSelector = useMemo(
    () => (s: any) => s.realtime.usersInRoom[id ?? ""] ?? EMPTY_ARRAY,
    [id]
  );
  const cursorsSelector = useMemo(
    () => (s: any) => s.realtime.cursors[id ?? ""] ?? EMPTY_OBJECT,
    [id]
  );
  
  const collaborators = useAppSelector(collaboratorsSelector);
  const cursors = useAppSelector(cursorsSelector);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showCanvasModal, setShowCanvasModal] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const updateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cursorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRemoteUpdateRef = useRef(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const contentLoadedRef = useRef(false); // Track if content has been loaded from server
  const pendingSaveRef = useRef<string | null>(null); // Track pending content to save
  const lastLocalEditTimeRef = useRef<number | null>(null); // Track last local keystroke for conflict avoidance

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
    ],
    content: active?.content || "",
    editable: true,
    editorProps: {
      attributes: {
        class: "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[400px] p-4",
      },
    },
    onUpdate: ({ editor }) => {
      if (isRemoteUpdateRef.current) {
        logger.debug("Skipping onUpdate - remote update in progress", { 
          noteId: id,
          isRemoteUpdate: isRemoteUpdateRef.current,
          contentLoaded: contentLoadedRef.current,
        });
        return;
      }

      if (!id) {
        logger.debug("Skipping onUpdate - no note ID", { noteId: id });
        return;
      }

      const html = editor.getHTML();
      const title = active?.title || "";
      const textContent = editor.getText().trim();

      lastLocalEditTimeRef.current = Date.now();

      dispatch(updateActiveContent({ content: html, title }));

      logger.debug("Editor onUpdate triggered", {
        noteId: id,
        htmlLength: html.length,
        textLength: textContent.length,
        hasText: !!textContent,
        contentLoaded: contentLoadedRef.current,
        htmlPreview: html.substring(0, 100),
      });

      if (id && user) {
        dispatch(setTyping({ noteId: id, userId: user.email || "", isTyping: true }));
        socket.emit("note:typing", {
          noteId: id,
          userId: user.email || "",
          userName: user.name || "Anonymous",
          isTyping: true,
        });

        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        typingTimeoutRef.current = setTimeout(() => {
          dispatch(setTyping({ noteId: id, userId: user.email || "", isTyping: false }));
          socket.emit("note:typing", {
            noteId: id,
            userId: user.email || "",
            userName: user.name || "Anonymous",
            isTyping: false,
          });
        }, 2000);
      }

      if (id && user) {
        socket.emit("note:update", {
          noteId: id,
          content: html,
          userId: user.email || "",
        });
        logger.debug("Socket event 'note:update' emitted immediately", {
          noteId: id,
          contentLength: html.length,
        });

        const { from } = editor.state.selection;
        const cursorData: any = { pos: from };

        socket.emit("note:cursorMove", {
          noteId: id,
          userId: user.email || "",
          userName: user.name || "Anonymous",
          cursor: cursorData,
        });

        dispatch(
          updateCursor({
            noteId: id,
            socketId: socket.id || "",
            cursor: cursorData,
          })
        );
      }
    },
    onSelectionUpdate: ({ editor }) => {
      // Track cursor position for live cursors (logical doc position only)
      if (id && user) {
        const { from } = editor.state.selection;

        // Debounce cursor updates
        if (cursorTimeoutRef.current) {
          clearTimeout(cursorTimeoutRef.current);
        }

        cursorTimeoutRef.current = setTimeout(() => {
          const doc = editor.state.doc;
          let line: number | undefined;
          let ch: number | undefined;

          try {
            const textBeforeWithNewlines = doc.textBetween(0, from, "\n");
            line = textBeforeWithNewlines.split("\n").length - 1;
            const lineStart = textBeforeWithNewlines.lastIndexOf("\n") + 1;
            ch = from - lineStart;
          } catch {
            // line/ch are optional, only for debugging
          }

          const cursorData: any = { pos: from };
          if (typeof line === "number") cursorData.line = line;
          if (typeof ch === "number") cursorData.ch = ch;

          socket.emit("note:cursorMove", {
            noteId: id,
            userId: user.email || "",
            userName: user.name || "Anonymous",
            cursor: cursorData,
          });

          // Store in local realtime state as well (used only for other users)
          dispatch(
            updateCursor({
              noteId: id,
              socketId: socket.id || "",
              cursor: cursorData,
            })
          );
        }, 50); // Reduced debounce for more responsive cursor updates
      }
    },
  });

  useEffect(() => {
    if (!id) return;

    const loadNote = async () => {
      try {
        contentLoadedRef.current = false;
        pendingSaveRef.current = null;
        isRemoteUpdateRef.current = false;
        
        if (editor) {
          logger.debug("Clearing editor content for new note", { noteId: id });
          editor.commands.setContent("");
        }
        
        logger.info("Loading note from server", { noteId: id });
        
        const note = await fetchNote(id);
        const contentLength = note.content?.length || 0;
        const hasContent = !!(note.content && note.content !== "" && note.content !== "<p></p>" && note.content !== "<p><br></p>");
        
        logger.info("Note loaded from server", { 
          noteId: id, 
          contentLength,
          hasContent,
          title: note.title,
          contentPreview: note.content?.substring(0, 100),
        });
        
        if (!note.content) {
          logger.warn("Note content is null/undefined, setting to empty string", { noteId: id });
          note.content = "";
        }
        
        contentPersistenceLogger.logLoad(
          id,
          user?.email || "unknown",
          contentLength,
          hasContent,
          note.content?.substring(0, 100),
          { title: note.title, tags: note.tags }
        );
        
        dispatch(setActive(note));
        if (note.tags) {
          setTags(note.tags);
        }
        
        if (editor) {
          setTimeout(() => {
            if (note._id !== id) {
              logger.warn("Note ID changed during load - skipping editor update", {
                loadedNoteId: note._id,
                currentNoteId: id
              });
              return;
            }
            
            const noteContent = note.content || "";
            logger.debug("Setting editor content from loaded note", { 
              noteId: id, 
              contentLength: noteContent.length,
              contentPreview: noteContent.substring(0, 50)
            });
            isRemoteUpdateRef.current = true;
            
            editor.commands.setContent(noteContent);
            
            setTimeout(() => {
              if (note._id === id && editor) {
                isRemoteUpdateRef.current = false;
                contentLoadedRef.current = true;
                
                logger.info("✅ Note loaded - flags reset, editor ready for saves", { 
                  noteId: id, 
                  contentLoaded: contentLoadedRef.current,
                  isRemoteUpdate: isRemoteUpdateRef.current,
                  editorReady: !!editor,
                  editorContentLength: editor.getHTML().length || 0
                });
              } else {
                logger.warn("Note ID changed or editor not available - not marking as loaded", {
                  loadedNoteId: note._id,
                  currentNoteId: id,
                  hasEditor: !!editor
                });
              }
            }, 100); // Reduced delay - reset flags quickly to allow saves
          }, 50);
        } else {
          contentLoadedRef.current = true;
        }
      } catch (err: any) {
        logger.error("Failed to load note", { noteId: id, error: err.message, stack: err.stack });
        navigate("/");
      }
    };

    loadNote();
  }, [id, dispatch, navigate, editor]);

  useEffect(() => {
    if (!editor || !active || !id) return;
    
    // Only update if this is the correct note
    if (active._id !== id) {
      logger.debug("Skipping editor update - note ID mismatch", { 
        activeNoteId: active._id, 
        currentNoteId: id 
      });
      return;
    }
    
    const currentContent = editor.getHTML();
    const noteContent = active.content || "";

    // Bail out quickly if nothing meaningful to sync
    if (!noteContent || currentContent === noteContent || !contentLoadedRef.current) {
      return;
    }
    
    // Don't update if there's a pending save or very recent save
    // (prevents collisions with the user's own auto‑save)
    const hasPendingSave = pendingSaveRef.current !== null;
    const timeSinceLastSave = lastSaved ? Date.now() - lastSaved.getTime() : Infinity;
    const isRecentSave = timeSinceLastSave < 3000; // Within 3 seconds of save

    if (hasPendingSave || isRecentSave) {
      logger.debug("Skipping editor sync from active note - pending or recent save", {
        noteId: id,
        hasPendingSave,
        timeSinceLastSave,
      });
      return;
    }

    // Only update if server/Redux content is clearly NEWER than what the editor has.
    // This avoids the bug where freshly-typed text is replaced by an older saved version.
    const currentText = editor.getText().trim();
    const noteText = noteContent.replace(/<[^>]*>/g, "").trim();

    const currentLen = currentText.length;
    const noteLen = noteText.length;

    // Treat note as newer only if it has strictly more text content
    // by a reasonable margin (to allow collaborator edits to win),
    // and not when it's shorter or only slightly different.
    const noteIsClearlyNewer = noteLen > currentLen + 5;

    if (!noteIsClearlyNewer) {
      logger.debug("Skipping editor sync - local content is newer or similar length", {
        noteId: id,
        currentLen,
        noteLen,
      });
      return;
    }

    logger.debug("Updating editor content from active note (server appears newer)", { 
      noteId: id, 
      contentLength: noteContent.length,
      currentLength: currentContent.length,
      currentLen,
      noteLen,
    });

    isRemoteUpdateRef.current = true; // Prevent triggering save
    editor.commands.setContent(noteContent);
    setTimeout(() => {
      isRemoteUpdateRef.current = false;
    }, 300);
  }, [active?._id, active?.content, editor, id, lastSaved]);

  // Join socket room (lifecycle of being on this note)
  useEffect(() => {
    if (!id || !user) return;

    socket.emit("note:join", {
      noteId: id,
      userId: user.email || "",
      userName: user.name || "Anonymous",
    });

    return () => {
      logger.info("Cleaning up editor socket room - noteId changing or unmounting", { noteId: id });

      socket.emit("note:leave", { noteId: id });
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (cursorTimeoutRef.current) {
        clearTimeout(cursorTimeoutRef.current);
      }
    };
  }, [id, user]);

  // Auto-save when leaving the note (navigation, route change, etc.)
  // This effect depends on the live editor instance so it always has
  // the latest content when saving.
  useEffect(() => {
    if (!id || !user || !editor) return;

    return () => {
      logger.info("Auto-saving note on exit (unmount or noteId change)", { noteId: id });

      const currentHtml = editor.getHTML();
      const textContent = editor.getText().trim();

      // If there's content to save, save it immediately
      if (textContent && currentHtml && currentHtml !== "<p></p>" && currentHtml !== "<p><br></p>") {
        // Fire-and-forget save; we don't await because we're in a cleanup.
        updateNoteApi(id, { content: currentHtml, manualSave: true })
          .then(() => {
            logger.info("Content auto-saved successfully on exit", {
              noteId: id,
              contentLength: currentHtml.length,
            });
          })
          .catch((err: any) => {
            logger.error("Failed to auto-save content on exit", {
              noteId: id,
              error: err.message,
              response: err.response?.data,
            });
          });
      } else {
        logger.debug("Skip auto-save on exit - no meaningful content", {
          noteId: id,
          hasText: !!textContent,
        });
      }
    };
  }, [id, user, editor]);

  useEffect(() => {
    if (!id || !editor) return;

    const handleUpdate = (data: { noteId: string; content: string; userId: string }) => {
      if (data.noteId === id && data.userId !== user?.email && editor) {
        isRemoteUpdateRef.current = true;
        const currentContent = editor.getHTML();
        const currentText = editor.getText();
        const remoteText = data.content.replace(/<[^>]*>/g, '').trim();
        
        if (data.content && data.content !== currentContent && data.content !== "<p></p>" && data.content !== "<p><br></p>") {
          const isNewer = data.content.length > currentContent.length || 
                         Math.abs(data.content.length - currentContent.length) > 10 ||
                         currentText !== remoteText;
          
          if (isNewer) {
            logger.debug("Received remote update - applying", { 
              noteId: id, 
              contentLength: data.content.length,
              currentLength: currentContent.length,
              isNewer
            });
            editor.commands.setContent(data.content);
            dispatch(updateNoteFromServer({ _id: id, content: data.content }));
          } else {
            logger.debug("Skipping remote update - content not newer", {
              noteId: id,
              remoteLength: data.content.length,
              currentLength: currentContent.length
            });
          }
        }
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 100);
      }
    };

    const handleSaved = (data: { noteId: string; content: string; title?: string; updatedAt: string; userId?: string }) => {
      if (data.noteId === id && editor) {
        const currentContent = editor.getHTML();
        const currentIsEmpty = !currentContent || currentContent === "<p></p>" || currentContent === "<p><br></p>";
        const dataIsEmpty = !data.content || data.content === "" || data.content === "<p></p>" || data.content === "<p><br></p>";
        
        logger.debug("Received note:saved event", {
          noteId: id,
          fromUserId: data.userId,
          currentUserId: user?.email,
          dataContentLength: data.content?.length || 0,
          currentContentLength: currentContent.length,
          dataIsEmpty,
          currentIsEmpty,
          contentsMatch: currentContent === data.content,
        });
        
        // Only update if:
        // 1. Data has content AND it's different from current
        // 2. It's not from the same user (to avoid overwriting own changes)
        // 3. Current content is not empty (to avoid overwriting unsaved content)
        if (!dataIsEmpty && data.content !== currentContent && 
            (!data.userId || data.userId !== user?.email) && !currentIsEmpty) {
          logger.info("Updating editor from saved event", {
            noteId: id,
            contentLength: data.content.length,
            contentPreview: data.content.substring(0, 100),
          });
          
          // Log socket event to content persistence logger
          contentPersistenceLogger.logSocketEvent(
            id,
            data.userId || "unknown",
            "note:saved",
            data.content.length,
            !dataIsEmpty,
            data.content.substring(0, 100),
            { applied: true }
          );
          
          isRemoteUpdateRef.current = true;
          editor.commands.setContent(data.content);
          setTimeout(() => {
            isRemoteUpdateRef.current = false;
          }, 100);
        } else {
          const reason = dataIsEmpty ? "data is empty" : 
                        data.content === currentContent ? "content matches" :
                        data.userId === user?.email ? "same user" :
                        currentIsEmpty ? "current is empty" : "unknown";
          
          logger.debug("Skipping editor update from saved event", {
            noteId: id,
            reason,
          });
          
          // Log skipped socket event
          contentPersistenceLogger.logSocketEvent(
            id,
            data.userId || "unknown",
            "note:saved",
            data.content?.length || 0,
            !dataIsEmpty,
            data.content?.substring(0, 100),
            { applied: false, reason }
          );
        }
        
        // Only update Redux store if content is not empty
        if (!dataIsEmpty) {
          logger.debug("Updating Redux store with saved content", { noteId: id, contentLength: data.content.length });
          dispatch(updateNoteFromServer({ _id: id, content: data.content, title: data.title, updatedAt: data.updatedAt }));
        } else {
          logger.warn("Saved event has empty content - preserving current content in Redux", {
            noteId: id,
            currentContentLength: currentContent.length,
          });
          // Only update title and timestamp if content is empty
          dispatch(updateNoteFromServer({ _id: id, content: currentContent, title: data.title, updatedAt: data.updatedAt }));
        }
        setLastSaved(new Date(data.updatedAt));
        setSaving(false);
      }
    };

    socket.on("note:updated", handleUpdate);
    socket.on("note:saved", handleSaved);

    return () => {
      socket.off("note:updated", handleUpdate);
      socket.off("note:saved", handleSaved);
    };
  }, [id, editor, dispatch, user]);

  // Auto-save title changes
  const handleTitleChange = useCallback(
    async (newTitle: string) => {
      if (!active || !id) return;

      dispatch(updateActiveContent({ content: active.content || "", title: newTitle }));
      setSaving(true);

      try {
        await updateNoteApi(id, { content: active.content || "", title: newTitle, manualSave: true });
        setLastSaved(new Date());
      } catch (err) {
        console.error("Failed to save title:", err);
      } finally {
        setSaving(false);
      }
    },
    [active, id, dispatch]
  );

  const handleTagChange = async (newTags: string[]) => {
    if (!id) return;
    try {
      await updateNoteApi(id, { tags: newTags });
      setTags(newTags);
    } catch (err) {
      console.error("Failed to update tags:", err);
    }
  };

  const handleCanvasSave = useCallback((dataURL: string) => {
    if (!editor) return;
    // Insert image at cursor position
    editor.chain().focus().setImage({ src: dataURL }).run();
  }, [editor]);

  const handleManualSave = useCallback(async () => {
    if (!id || !user || !editor || !active) {
      logger.warn("Cannot save - missing required data", { 
        hasId: !!id, 
        hasUser: !!user, 
        hasEditor: !!editor, 
        hasActive: !!active 
      });
      return;
    }

    const currentHtml = editor.getHTML();
    const textContent = editor.getText().trim();
    const currentTitle = active.title || "";

    // Check if content is empty
    const isEmptyContent = (!textContent || textContent.length === 0) && 
                           (!currentHtml || currentHtml === "<p></p>" || currentHtml === "<p><br></p>" || currentHtml.length < 10);

    if (isEmptyContent && !currentTitle) {
      logger.warn("Cannot save - content and title are both empty");
      alert("Cannot save: Note is empty. Please add some content or a title.");
      return;
    }

    try {
      setSaving(true);
      logger.info("Manual save triggered", {
        noteId: id,
        contentLength: currentHtml.length,
        textLength: textContent.length,
        title: currentTitle,
        contentPreview: currentHtml.substring(0, 100),
      });

      // Log manual save attempt
      contentPersistenceLogger.logSave(
        id,
        user.email || "unknown",
        currentHtml.length,
        !!textContent,
        false, // success will be updated
        currentHtml.substring(0, 100),
        undefined,
        { type: "manual", triggeredBy: "user" }
      );

      // Save both content and title with manualSave flag
      const response = await updateNoteApi(id, { 
        content: currentHtml,
        title: currentTitle,
        manualSave: true // Mark as manual save for immediate persistence
      });

      const savedContentLength = response.content?.length || 0;
      const savedHasContent = !!(response.content && response.content !== "" && response.content !== "<p></p>" && response.content !== "<p><br></p>");

      logger.info("Manual save completed successfully", {
        noteId: id,
        savedContentLength,
        savedTitle: response.title,
        savedContentPreview: response.content?.substring(0, 100),
      });

      // Log successful manual save
      contentPersistenceLogger.logSave(
        id,
        user.email || "unknown",
        savedContentLength,
        savedHasContent,
        true,
        response.content?.substring(0, 100),
        undefined,
        { type: "manual", completed: true }
      );

      // Update Redux store
      dispatch(updateActiveContent({ content: response.content || currentHtml, title: response.title || currentTitle }));
      
      setLastSaved(new Date());
      
      // Show success feedback
      logger.info("Note saved successfully!");
    } catch (err: any) {
      logger.error("Manual save failed", {
        noteId: id,
        error: err.message,
        response: err.response?.data,
        status: err.response?.status,
      });

      // Log error
      contentPersistenceLogger.logError(
        id,
        user.email,
        "MANUAL_SAVE",
        err.message,
        { response: err.response?.data, status: err.response?.status }
      );

      alert(`Failed to save note: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }, [id, user, editor, active, dispatch]);

  const handleRefresh = useCallback(async () => {
    if (!id || !user) return;
    
    setIsRefreshing(true);
    try {
      logger.info("Refreshing note from server", { noteId: id });
      
      // Clear flags to force reload
      contentLoadedRef.current = false;
      isRemoteUpdateRef.current = false;
      
      // Reload note from server
      const note = await fetchNote(id);
      const contentLength = note.content?.length || 0;
      const hasContent = !!(note.content && note.content !== "" && note.content !== "<p></p>" && note.content !== "<p><br></p>");
      
      logger.info("Note refreshed from server", { 
        noteId: id, 
        contentLength,
        hasContent,
        title: note.title,
        contentPreview: note.content?.substring(0, 100),
      });
      
      // Ensure content is not null/undefined
      if (!note.content) {
        note.content = "";
      }
      
      // Update Redux store
      dispatch(setActive(note));
      if (note.tags) {
        setTags(note.tags);
      }
      
      // Update editor content
      if (editor) {
        const noteContent = note.content || "";
        isRemoteUpdateRef.current = true;
        editor.commands.setContent(noteContent);
        
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
          contentLoadedRef.current = true;
          logger.info("Note refreshed and editor updated", { noteId: id });
        }, 100);
      }
      
      setLastSaved(new Date());
    } catch (err: any) {
      logger.error("Failed to refresh note", { noteId: id, error: err.message });
      alert("Failed to refresh note. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  }, [id, user, editor, dispatch]);

  if (!active) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="glass rounded-2xl p-8 shadow-xl">
          <div className="flex items-center gap-3">
            <svg className="animate-spin h-6 w-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-gray-700 font-medium">Loading note...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-screen p-6">
      <div className="flex-1 glass rounded-2xl shadow-xl p-8">
        <div className="mb-6 flex flex-wrap gap-3 items-center">
          <input
            className="flex-1 text-3xl font-bold bg-transparent border-none outline-none text-gray-800 placeholder-gray-400 min-w-[200px]"
            value={active.title || ""}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Untitled"
          />
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handleManualSave}
              disabled={saving}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-md hover:shadow-lg ${
                saving
                  ? "bg-gray-400 text-white cursor-not-allowed"
                  : "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
              }`}
              title={saving ? "Saving..." : "Save Note (Ctrl+S)"}
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  Save
                </>
              )}
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 glass hover:bg-white/90 rounded-xl text-sm font-medium text-gray-700 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              title="Refresh Note"
            >
              {isRefreshing ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Refreshing...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </>
              )}
            </button>
            <button
              onClick={() => setShowVersionHistory(true)}
              className="flex items-center gap-2 px-4 py-2 glass hover:bg-white/90 rounded-xl text-sm font-medium text-gray-700 transition-all shadow-md hover:shadow-lg"
              title="Version History"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              History
            </button>
            <button
              onClick={() => setShowShareModal(true)}
              className="flex items-center gap-2 px-4 py-2 glass hover:bg-white/90 rounded-xl text-sm font-medium text-gray-700 transition-all shadow-md hover:shadow-lg"
              title="Share"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Share
            </button>
            <button
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-md hover:shadow-lg ${
                showComments 
                  ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white" 
                  : "glass hover:bg-white/90 text-gray-700"
              }`}
              title="Comments"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Comments
            </button>
            <button
              onClick={() => setShowActivity(!showActivity)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-md hover:shadow-lg ${
                showActivity 
                  ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white" 
                  : "glass hover:bg-white/90 text-gray-700"
              }`}
              title="Activity"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Activity
            </button>
            <button
              onClick={() => setShowCanvasModal(true)}
              className="flex items-center gap-2 px-4 py-2 glass hover:bg-white/90 rounded-xl text-sm font-medium text-gray-700 transition-all shadow-md hover:shadow-lg"
              title="Insert Canvas Drawing"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Draw
            </button>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
            <span className="text-sm text-gray-600 font-medium">Tags</span>
          </div>
          <input
            type="text"
            value={tags.join(", ")}
            onChange={(e) => {
              const newTags = e.target.value.split(",").map((t) => t.trim()).filter(Boolean);
              setTags(newTags);
            }}
            onBlur={() => handleTagChange(tags)}
            placeholder="Add tags (comma separated)"
            className="w-full px-4 py-3 glass border border-white/20 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
        </div>

        <div className="editor-wrapper relative bg-white rounded-xl p-6 min-h-[500px] shadow-inner" ref={editorRef}>
          <EditorContent editor={editor} />
          {/* Render live cursors */}
          {editor &&
            Object.entries(cursors).map(([socketId, cursor]: [string, any]) => {
              const collaborator = collaborators.find((c: any) => c.socketId === socketId);
              if (!collaborator || collaborator.userId === user?.email) return null;

              if (!editorRef.current || typeof cursor?.pos !== "number") return null;

              const doc = editor.state.doc;
              const docSize = doc.content.size || 0;
              // Clamp to valid range to avoid coordsAtPos errors
              let targetPos = Math.max(1, Math.min(cursor.pos, docSize - 1));

              let top = 0;
              let left = 0;

              try {
                const view = editor.view;
                let coords = view.coordsAtPos(targetPos);

                // Special handling for spaces: sometimes coordsAtPos for a space
                // returns the same X as the previous character. Try pos+1 and
                // prefer the one that is visually further to the right on the
                // same line so the caret appears to advance over spaces.
                const nextPos = Math.min(targetPos + 1, docSize - 1);
                if (nextPos !== targetPos) {
                  try {
                    const nextCoords = view.coordsAtPos(nextPos);
                    const sameLine = Math.abs(nextCoords.top - coords.top) < 2;
                    if (sameLine && nextCoords.left > coords.left + 1) {
                      coords = nextCoords;
                    }
                  } catch {
                    // ignore fallback failure, keep original coords
                  }
                }

                const wrapperRect = editorRef.current.getBoundingClientRect();
                top = coords.top - wrapperRect.top;
                left = coords.left - wrapperRect.left;
              } catch (e) {
                // Fallback: approximate based on line/ch if coordsAtPos fails
                const line = cursor?.line || 0;
                const ch = cursor?.ch || 0;
                top = line * 24 + 24; // padding approximation
                left = ch * 8 + 24;
              }

              return (
                <div
                  key={socketId}
                  className="absolute pointer-events-none z-10"
                  style={{
                    top,
                    left,
                    transform: "translateY(-1px)", // Slight adjustment to align with text baseline
                  }}
                >
                  <div className="w-0.5 h-5 bg-blue-500 animate-pulse" />
                  <div className="absolute top-5 left-0 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs px-2 py-1 rounded-lg whitespace-nowrap shadow-lg">
                    {collaborator.userName}
                  </div>
                </div>
              );
            })}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200/50">
          <AutoSaveIndicator saving={saving} lastSaved={lastSaved} />
        </div>
      </div>

      <aside className="w-full lg:w-80 space-y-4">
        <div className="glass rounded-2xl shadow-xl p-6">
          <h3 className="font-bold text-lg mb-4 text-gray-800 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Collaborators
          </h3>
          <CollaboratorList collaborators={collaborators} currentUserId={user?.email} />
        </div>

        {showComments && (
          <div className="glass rounded-2xl shadow-xl">
            <CommentsPanel noteId={id!} />
          </div>
        )}

        {showActivity && (
          <div className="glass rounded-2xl shadow-xl">
            <ActivityFeed noteId={id} />
          </div>
        )}

        <div className="glass rounded-2xl shadow-xl p-6">
          <button
            onClick={() => navigate("/")}
            className="w-full flex items-center justify-center gap-2 glass hover:bg-white/90 text-gray-700 px-4 py-3 rounded-xl transition-all shadow-md hover:shadow-lg font-medium"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Notes
          </button>
        </div>
      </aside>

      {showVersionHistory && id && (
        <VersionHistory noteId={id} onClose={() => setShowVersionHistory(false)} />
      )}

      {showShareModal && id && (
        <ShareModal noteId={id} onClose={() => setShowShareModal(false)} />
      )}
      
      <CanvasDrawingModal
        isOpen={showCanvasModal}
        onClose={() => setShowCanvasModal(false)}
        onSave={handleCanvasSave}
      />
    </div>
  );
}
