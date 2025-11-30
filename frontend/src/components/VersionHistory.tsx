import React, { useEffect, useState } from "react";
import { getVersions, restoreVersion, type NoteVersion } from "../api/versionApi";
import { useAppDispatch } from "../store/hooks";
import { setActive, updateNoteFromServer } from "../store/slices/notesSlice";

interface VersionHistoryProps {
  noteId: string;
  onClose: () => void;
}

export default function VersionHistory({ noteId, onClose }: VersionHistoryProps) {
  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<NoteVersion | null>(null);
  const dispatch = useAppDispatch();

  useEffect(() => {
    loadVersions();
  }, [noteId]);

  const loadVersions = async () => {
    try {
      setLoading(true);
      const data = await getVersions(noteId);
      setVersions(data);
    } catch (error) {
      console.error("Failed to load versions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (version: NoteVersion) => {
    if (!confirm(`Restore to version ${version.versionNumber}? This will create a new version.`)) {
      return;
    }

    try {
      const result = await restoreVersion(noteId, version._id);
      dispatch(updateNoteFromServer(result.note));
      if (result.note._id === noteId) {
        dispatch(setActive(result.note));
      }
      alert("Version restored successfully!");
      onClose();
    } catch (error) {
      console.error("Failed to restore version:", error);
      alert("Failed to restore version");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-2xl font-bold">Version History</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">
            ×
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-1/3 border-r overflow-y-auto p-4">
            {loading ? (
              <div className="text-center text-gray-500">Loading...</div>
            ) : versions.length === 0 ? (
              <div className="text-center text-gray-500">No versions found</div>
            ) : (
              <div className="space-y-2">
                {versions.map((version) => (
                  <div
                    key={version._id}
                    className={`p-3 border rounded cursor-pointer hover:bg-gray-50 ${
                      selectedVersion?._id === version._id ? "bg-blue-50 border-blue-500" : ""
                    }`}
                    onClick={() => setSelectedVersion(version)}
                  >
                    <div className="font-semibold">Version {version.versionNumber}</div>
                    <div className="text-sm text-gray-500">
                      {new Date(version.createdAt).toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      by {version.createdBy.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {selectedVersion ? (
              <div>
                <div className="mb-4 flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-semibold">{selectedVersion.title || "Untitled"}</h3>
                    <p className="text-sm text-gray-500">
                      Version {selectedVersion.versionNumber} • {new Date(selectedVersion.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRestore(selectedVersion)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                  >
                    Restore This Version
                  </button>
                </div>
                <div
                  className="prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: selectedVersion.content }}
                />
              </div>
            ) : (
              <div className="text-center text-gray-500 mt-20">
                Select a version to view
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

