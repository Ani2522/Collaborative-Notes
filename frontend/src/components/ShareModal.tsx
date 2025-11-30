import React, { useState, useEffect } from "react";
import { createShare, getShares, updateShare, deleteShare, type Share } from "../api/shareApi";

interface ShareModalProps {
  noteId: string;
  onClose: () => void;
}

export default function ShareModal({ noteId, onClose }: ShareModalProps) {
  const [shares, setShares] = useState<Share[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    permission: "view" as "view" | "edit" | "admin",
    expiresInDays: "",
    password: "",
    isPublic: false,
    sharedWithEmail: "",
  });

  useEffect(() => {
    loadShares();
  }, [noteId]);

  const loadShares = async () => {
    try {
      setLoading(true);
      const data = await getShares(noteId);
      setShares(data);
    } catch (error) {
      console.error("Failed to load shares:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      const share = await createShare(noteId, {
        permission: formData.permission,
        expiresInDays: formData.expiresInDays ? Number(formData.expiresInDays) : undefined,
        password: formData.password || undefined,
        isPublic: formData.isPublic,
        sharedWithEmail: formData.sharedWithEmail || undefined,
      });
      setShares([...shares, share]);
      const message = formData.sharedWithEmail 
        ? `Note shared with ${formData.sharedWithEmail}! They should see it in their notes list.`
        : "Share created! Link copied to clipboard.";
      alert(message);
      if (share.token) {
        navigator.clipboard.writeText(`${window.location.origin}/shared/${share.token}`);
      }
      setFormData({
        permission: "view",
        expiresInDays: "",
        password: "",
        isPublic: false,
        sharedWithEmail: "",
      });
    } catch (error: any) {
      alert(error?.response?.data?.message || "Failed to create share");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteShare = async (shareId: string) => {
    if (!confirm("Delete this share?")) return;
    try {
      await deleteShare(shareId);
      setShares(shares.filter((s) => s._id !== shareId));
    } catch (error) {
      alert("Failed to delete share");
    }
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/shared/${token}`);
    alert("Link copied to clipboard!");
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-white/20">
        <div className="p-6 border-b border-gray-200/50 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-1">Share Note</h2>
            <p className="text-sm text-gray-600">Create shareable links and manage permissions</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 flex items-center justify-center rounded-xl glass hover:bg-red-50 text-gray-500 hover:text-red-600 transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <form onSubmit={handleCreateShare} className="mb-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Permission Level</label>
              <select
                value={formData.permission}
                onChange={(e) => setFormData({ ...formData, permission: e.target.value as any })}
                className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              >
                <option value="view">View Only</option>
                <option value="edit">Can Edit</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Share With Email (optional)</label>
              <input
                type="email"
                value={formData.sharedWithEmail}
                onChange={(e) => setFormData({ ...formData, sharedWithEmail: e.target.value })}
                placeholder="user@example.com"
                className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              />
            </div>

            <div className="flex items-center p-4 glass rounded-xl border border-white/20">
              <input
                type="checkbox"
                id="isPublic"
                checked={formData.isPublic}
                onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <label htmlFor="isPublic" className="ml-3 text-sm font-medium text-gray-700">
                Public link (anyone with link can access)
              </label>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Expires In (days, optional)</label>
              <input
                type="number"
                value={formData.expiresInDays}
                onChange={(e) => setFormData({ ...formData, expiresInDays: e.target.value })}
                placeholder="7"
                className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password (optional)</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Protect with password"
                className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {creating ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating...
                </span>
              ) : (
                "Create Share Link"
              )}
            </button>
          </form>

          <div className="border-t border-gray-200/50 pt-6">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Active Shares
            </h3>
            {loading ? (
              <div className="text-center py-8 text-gray-500">
                <svg className="animate-spin h-6 w-6 text-blue-600 mx-auto mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Loading...
              </div>
            ) : shares.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <p>No active shares</p>
              </div>
            ) : (
              <div className="space-y-3">
                {shares.map((share) => (
                  <div key={share._id} className="p-4 glass rounded-xl border border-white/20 flex justify-between items-center card-hover">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-800 mb-1">
                        {share.isPublic ? "Public Link" : share.sharedWith?.email || "Private"}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-medium">
                          {share.permission}
                        </span>
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {share.expiresAt ? `Expires ${new Date(share.expiresAt).toLocaleDateString()}` : "No expiration"}
                        </span>
                      </div>
                      {share.token && (
                        <div className="text-xs text-gray-400 font-mono truncate bg-gray-50 px-2 py-1 rounded">
                          {share.token.substring(0, 30)}...
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      {share.token && (
                        <button
                          onClick={() => copyLink(share.token)}
                          className="px-3 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors"
                        >
                          Copy
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteShare(share._id)}
                        className="px-3 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

