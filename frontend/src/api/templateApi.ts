import API from "./axiosClient";

export interface Template {
  _id: string;
  name: string;
  description?: string;
  content: string;
  category: "meeting" | "todo" | "journal" | "project" | "custom";
  createdBy?: { _id: string; name: string };
  isPublic: boolean;
  usageCount: number;
  createdAt: string;
}

export const getTemplates = async (category?: string) => {
  const res = await API.get<Template[]>("/templates", { params: { category } });
  return res.data;
};

export const createTemplate = async (data: {
  name: string;
  description?: string;
  content: string;
  category?: string;
}) => {
  const res = await API.post<Template>("/templates", data);
  return res.data;
};

export const useTemplate = async (templateId: string) => {
  const res = await API.post<{ content: string; name: string }>(`/templates/${templateId}/use`);
  return res.data;
};

