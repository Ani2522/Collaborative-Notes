import API from "./axiosClient";

export interface Share {
  _id: string;
  noteId: string;
  sharedBy: { _id: string; name: string; email: string };
  sharedWith?: { _id: string; name: string; email: string };
  token: string;
  permission: "view" | "edit" | "admin";
  expiresAt?: string;
  isPublic: boolean;
  createdAt: string;
}

export const createShare = async (noteId: string, data: {
  permission?: "view" | "edit" | "admin";
  expiresInDays?: number;
  password?: string;
  isPublic?: boolean;
  sharedWithEmail?: string;
}) => {
  const res = await API.post<Share>(`/notes/${noteId}/share`, data);
  return res.data;
};

export const getShares = async (noteId: string) => {
  const res = await API.get<Share[]>(`/notes/${noteId}/shares`);
  return res.data;
};

export const getSharedNote = async (token: string, password?: string) => {
  const res = await API.post(`/shared/${token}`, { password });
  return res.data;
};

export const updateShare = async (shareId: string, data: {
  permission?: "view" | "edit" | "admin";
  expiresInDays?: number;
  password?: string;
}) => {
  const res = await API.put<Share>(`/shares/${shareId}`, data);
  return res.data;
};

export const deleteShare = async (shareId: string) => {
  const res = await API.delete(`/shares/${shareId}`);
  return res.data;
};

