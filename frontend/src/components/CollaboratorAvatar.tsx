import React from "react";
import type { Collaborator } from "../store/slices/realtimeSlice";

interface CollaboratorAvatarProps {
  collaborator: Collaborator;
  size?: "sm" | "md" | "lg";
}

const colors = [
  "#3B82F6", // blue
  "#10B981", // green
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#06B6D4", // cyan
  "#F97316", // orange
];

const getColorForUser = (userId: string): string => {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export default function CollaboratorAvatar({ collaborator, size = "md" }: CollaboratorAvatarProps) {
  const color = collaborator.color || getColorForUser(collaborator.userId);
  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-10 h-10 text-base",
  };

  const initials = collaborator.userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center text-white font-semibold shadow-md border-2 border-white`}
      style={{ 
        background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
      }}
      title={collaborator.userName}
    >
      {initials}
    </div>
  );
}

