import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setActive, updateNoteFromServer } from "../store/slices/notesSlice";
import { socket } from "../sockets/socket";
import { fetchNote, updateNoteApi } from "../api/notesApi";
import CanvasEditor from "../components/CanvasEditor";
import AutoSaveIndicator from "../components/AutoSaveIndicator";
import CollaboratorList from "../components/CollaboratorList";

const EMPTY_ARRAY: never[] = [];

export default function CanvasNote() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const active = useAppSelector((s) => s.notes.active);
  const user = useAppSelector((s) => s.auth.user);
  
  // Memoize selector to prevent unnecessary rerenders
  const collaboratorsSelector = useMemo(
    () => (s: any) => s.realtime.usersInRoom[id ?? ""] ?? EMPTY_ARRAY,
    [id]
  );
  const collaborators = useAppSelector(collaboratorsSelector);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    if (!id) return;

    const loadNote = async () => {
      try {
        const note = await fetchNote(id);
        dispatch(setActive(note));
      } catch (err) {
        console.error("Failed to load note:", err);
        navigate("/");
      }
    };

    loadNote();
  }, [id, dispatch, navigate]);

  useEffect(() => {
    if (!id || !user) return;

    socket.emit("note:join", {
      noteId: id,
      userId: user.email || "",
      userName: user.name || "Anonymous",
    });

    return () => {
      socket.emit("note:leave", { noteId: id });
    };
  }, [id, user]);

  const handleCanvasSave = useCallback(
    async (dataURL: string) => {
      if (!id) return;

      setSaving(true);
      try {
        await updateNoteApi(id, { content: dataURL });
        setLastSaved(new Date());
      } catch (err) {
        console.error("Failed to save canvas:", err);
      } finally {
        setSaving(false);
      }
    },
    [id]
  );

  const handleTitleChange = async (newTitle: string) => {
    if (!active || !id) return;

    try {
      await updateNoteApi(id, { title: newTitle });
      dispatch(updateNoteFromServer({ ...active, title: newTitle }));
    } catch (err) {
      console.error("Failed to save title:", err);
    }
  };

  if (!active) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading canvas...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-screen bg-gray-50 p-4">
      <div className="flex-1 bg-white rounded-lg shadow-sm flex flex-col">
        <div className="p-4 border-b">
          <input
            className="w-full text-2xl font-bold border-none outline-none"
            value={active.title || ""}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Canvas Note"
          />
          <AutoSaveIndicator saving={saving} lastSaved={lastSaved} />
        </div>

        <div className="flex-1 overflow-hidden">
          <CanvasEditor
            key={active._id} // Force remount when note changes
            noteId={id!}
            initialData={active.content || undefined}
            onSave={handleCanvasSave}
          />
        </div>
      </div>

      <aside className="w-full lg:w-80 bg-white rounded-lg shadow-sm p-6 h-fit">
        <h3 className="font-semibold text-lg mb-4">Collaborators</h3>
        <CollaboratorList collaborators={collaborators} currentUserId={user?.email} />

        <div className="mt-6 pt-6 border-t">
          <button
            onClick={() => navigate("/")}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded transition-colors"
          >
            ← Back to Notes
          </button>
        </div>
      </aside>
    </div>
  );
}

