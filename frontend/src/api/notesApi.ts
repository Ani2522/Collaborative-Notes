import API from "./axiosClient";
import type { Note } from "../store/slices/notesSlice";

export const fetchNotes = async (queryString = "") => {
  const url = `/notes${queryString}`;
  const res = await API.get<Note[]>(url);
  return res.data;
};

export const fetchNote = async (id: string) => {
  const res = await API.get<Note>(`/notes/${id}`);
  return res.data;
};

export const createNoteApi = async (payload: { title: string; content?: string }) => {
  const res = await API.post<Note>("/notes", payload);
  return res.data;
};

export const updateNoteApi = async (id: string, payload: { title?: string; content?: string; tags?: string[]; isArchived?: boolean; manualSave?: boolean }) => {
  const res = await API.put<Note>(`/notes/${id}`, payload);
  return res.data;
};

export const deleteNoteApi = async (id: string) => {
  const res = await API.delete(`/notes/${id}`);
  return res.data;
};
