import API from "./axiosClient";

export interface NoteVersion {
  _id: string;
  noteId: string;
  title: string;
  content: string;
  versionNumber: number;
  createdBy: { _id: string; name: string; email: string };
  createdAt: string;
}

export const getVersions = async (noteId: string) => {
  const res = await API.get<NoteVersion[]>(`/notes/${noteId}/versions`);
  return res.data;
};

export const getVersion = async (noteId: string, versionId: string) => {
  const res = await API.get<NoteVersion>(`/notes/${noteId}/versions/${versionId}`);
  return res.data;
};

export const restoreVersion = async (noteId: string, versionId: string) => {
  const res = await API.post(`/notes/${noteId}/versions/${versionId}/restore`);
  return res.data;
};

