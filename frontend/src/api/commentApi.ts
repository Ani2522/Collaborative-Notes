import API from "./axiosClient";

export interface Comment {
  _id: string;
  noteId: string;
  content: string;
  author: { _id: string; name: string; email: string };
  parentCommentId?: string;
  selection?: {
    start: number;
    end: number;
    text: string;
  };
  resolved: boolean;
  resolvedBy?: { _id: string; name: string; email: string };
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const getComments = async (noteId: string) => {
  const res = await API.get<Comment[]>(`/notes/${noteId}/comments`);
  return res.data;
};

export const createComment = async (noteId: string, data: {
  content: string;
  parentCommentId?: string;
  selection?: { start: number; end: number; text: string };
}) => {
  const res = await API.post<Comment>(`/notes/${noteId}/comments`, data);
  return res.data;
};

export const updateComment = async (commentId: string, content: string) => {
  const res = await API.put<Comment>(`/comments/${commentId}`, { content });
  return res.data;
};

export const resolveComment = async (commentId: string) => {
  const res = await API.post<Comment>(`/comments/${commentId}/resolve`);
  return res.data;
};

export const deleteComment = async (commentId: string) => {
  const res = await API.delete(`/comments/${commentId}`);
  return res.data;
};

