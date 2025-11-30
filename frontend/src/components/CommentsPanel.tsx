import React, { useEffect, useState } from "react";
import { getComments, createComment, resolveComment, deleteComment, type Comment } from "../api/commentApi";
import { useAppSelector } from "../store/hooks";
import { socket } from "../sockets/socket";

interface CommentsPanelProps {
  noteId: string;
}

export default function CommentsPanel({ noteId }: CommentsPanelProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const user = useAppSelector((s) => s.auth.user);

  useEffect(() => {
    loadComments();
    
    // Listen for real-time comment updates
    const handleCommentCreated = (comment: Comment) => {
      if (comment.noteId === noteId) {
        setComments((prev) => [...prev, comment]);
      }
    };

    const handleCommentUpdated = (comment: Comment) => {
      setComments((prev) => prev.map((c) => (c._id === comment._id ? comment : c)));
    };

    const handleCommentResolved = (comment: Comment) => {
      setComments((prev) => prev.map((c) => (c._id === comment._id ? comment : c)));
    };

    const handleCommentDeleted = (data: { commentId: string }) => {
      setComments((prev) => prev.filter((c) => c._id !== data.commentId));
    };

    socket.on("comment:created", handleCommentCreated);
    socket.on("comment:updated", handleCommentUpdated);
    socket.on("comment:resolved", handleCommentResolved);
    socket.on("comment:deleted", handleCommentDeleted);

    return () => {
      socket.off("comment:created", handleCommentCreated);
      socket.off("comment:updated", handleCommentUpdated);
      socket.off("comment:resolved", handleCommentResolved);
      socket.off("comment:deleted", handleCommentDeleted);
    };
  }, [noteId]);

  const loadComments = async () => {
    try {
      setLoading(true);
      const data = await getComments(noteId);
      setComments(data);
    } catch (error) {
      console.error("Failed to load comments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const comment = await createComment(noteId, { content: newComment });
      setComments([...comments, comment]);
      setNewComment("");
    } catch (error) {
      alert("Failed to add comment");
    }
  };

  const handleResolve = async (commentId: string) => {
    try {
      const updated = await resolveComment(commentId);
      setComments(comments.map((c) => (c._id === commentId ? updated : c)));
    } catch (error) {
      alert("Failed to resolve comment");
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;
    try {
      await deleteComment(commentId);
      setComments(comments.filter((c) => c._id !== commentId));
    } catch (error) {
      alert("Failed to delete comment");
    }
  };

  const topLevelComments = comments.filter((c) => !c.parentCommentId);
  const getReplies = (commentId: string) => comments.filter((c) => c.parentCommentId === commentId);

  return (
    <div className="p-6 h-full flex flex-col">
      <h3 className="font-bold text-lg mb-4 text-gray-800 flex items-center gap-2">
        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        Comments ({comments.length})
      </h3>

      <form onSubmit={handleSubmit} className="mb-6">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          className="w-full px-4 py-3 glass border border-white/20 rounded-xl mb-3 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent resize-none"
          rows={3}
        />
        <button
          type="submit"
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-4 py-2.5 rounded-xl hover:shadow-lg transition-all font-semibold"
        >
          Add Comment
        </button>
      </form>

      <div className="flex-1 overflow-y-auto space-y-4">
        {loading ? (
          <div className="text-center text-gray-500">Loading...</div>
        ) : topLevelComments.length === 0 ? (
          <div className="text-center text-gray-500">No comments yet</div>
        ) : (
          topLevelComments.map((comment) => (
            <CommentItem
              key={comment._id}
              comment={comment}
              replies={getReplies(comment._id)}
              onResolve={handleResolve}
              onDelete={handleDelete}
              currentUserId={user?.email}
            />
          ))
        )}
      </div>
    </div>
  );
}

function CommentItem({
  comment,
  replies,
  onResolve,
  onDelete,
  currentUserId,
}: {
  comment: Comment;
  replies: Comment[];
  onResolve: (id: string) => void;
  onDelete: (id: string) => void;
  currentUserId?: string;
}) {
  const isAuthor = comment.author.email === currentUserId;

  return (
    <div className={`glass rounded-xl p-4 mb-3 border border-white/20 ${comment.resolved ? "opacity-60" : ""}`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-400 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-md">
            {comment.author.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-gray-800">{comment.author.name}</div>
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {new Date(comment.createdAt).toLocaleString()}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {!comment.resolved && (
            <button
              onClick={() => onResolve(comment._id)}
              className="px-3 py-1 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors"
            >
              Resolve
            </button>
          )}
          {isAuthor && (
            <button
              onClick={() => onDelete(comment._id)}
              className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      </div>
      <p className="text-gray-700 leading-relaxed">{comment.content}</p>
      {comment.resolved && (
        <div className="text-xs text-green-600 mt-3 flex items-center gap-1 px-3 py-1.5 bg-green-50 rounded-lg">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Resolved by {comment.resolvedBy?.name}
        </div>
      )}
      {replies.length > 0 && (
        <div className="mt-4 ml-4 pl-4 border-l-2 border-blue-200 space-y-3">
          {replies.map((reply) => (
            <div key={reply._id} className="text-sm glass rounded-lg p-3">
              <span className="font-semibold text-gray-800">{reply.author.name}:</span> 
              <span className="text-gray-600 ml-2">{reply.content}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

