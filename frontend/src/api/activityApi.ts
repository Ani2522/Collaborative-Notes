import API from "./axiosClient";

export interface Activity {
  _id: string;
  noteId?: { _id: string; title: string };
  userId: { _id: string; name: string; email: string };
  type: "note_created" | "note_updated" | "note_deleted" | "note_shared" | "note_viewed" | "comment_added" | "comment_resolved" | "user_joined" | "user_left";
  metadata: any;
  createdAt: string;
}

export const getActivities = async (noteId?: string, limit?: number) => {
  const res = await API.get<Activity[]>("/activities", {
    params: { noteId, limit },
  });
  return res.data;
};

