import React, { useEffect, useState } from "react";
import { getActivities, type Activity } from "../api/activityApi";

interface ActivityFeedProps {
  noteId?: string;
}

export default function ActivityFeed({ noteId }: ActivityFeedProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, [noteId]);

  const loadActivities = async () => {
    try {
      setLoading(true);
      const data = await getActivities(noteId);
      setActivities(data);
    } catch (error) {
      console.error("Failed to load activities:", error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: Activity["type"]) => {
    switch (type) {
      case "note_created":
        return "📝";
      case "note_updated":
        return "✏️";
      case "note_deleted":
        return "🗑️";
      case "note_shared":
        return "🔗";
      case "note_viewed":
        return "👁️";
      case "comment_added":
        return "💬";
      case "comment_resolved":
        return "✅";
      case "user_joined":
        return "👤";
      case "user_left":
        return "👋";
      default:
        return "•";
    }
  };

  const getActivityText = (activity: Activity) => {
    const userName = activity.userId.name;
    const noteTitle = activity.noteId?.title || "a note";

    switch (activity.type) {
      case "note_created":
        return `${userName} created "${noteTitle}"`;
      case "note_updated":
        return `${userName} updated "${noteTitle}"`;
      case "note_deleted":
        return `${userName} deleted "${noteTitle}"`;
      case "note_shared":
        return `${userName} shared "${noteTitle}"`;
      case "note_viewed":
        return `${userName} viewed "${noteTitle}"`;
      case "comment_added":
        return `${userName} added a comment on "${noteTitle}"`;
      case "comment_resolved":
        return `${userName} resolved a comment on "${noteTitle}"`;
      case "user_joined":
        return `${userName} joined "${noteTitle}"`;
      case "user_left":
        return `${userName} left "${noteTitle}"`;
      default:
        return `${userName} performed an action`;
    }
  };

  return (
    <div className="p-6">
      <h3 className="font-bold text-lg mb-4 text-gray-800 flex items-center gap-2">
        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        Activity Feed
      </h3>
      {loading ? (
        <div className="text-center py-8 text-gray-500">
          <svg className="animate-spin h-6 w-6 text-purple-600 mx-auto mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-sm">Loading...</p>
        </div>
      ) : activities.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm">No activity yet</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {activities.map((activity) => (
            <div key={activity._id} className="flex items-start gap-3 p-3 glass rounded-xl border border-white/20 hover:bg-white/90 transition-all">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-sm shadow-md">
                {getActivityIcon(activity.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-800 font-medium">{getActivityText(activity)}</div>
                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {new Date(activity.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

