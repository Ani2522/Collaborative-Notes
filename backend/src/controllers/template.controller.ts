import { Request, Response } from "express";
import { Template } from "../models/template.model";

export const getTemplates = async (req: any, res: Response) => {
  try {
    const { category } = req.query;
    const query: any = { 
      $or: [
        { isPublic: true }, 
        ...(req.user?._id ? [{ createdBy: req.user._id }] : [])
      ] 
    };
    
    // If no user templates and no public templates, return empty array
    if (!req.user?._id && query.$or.length === 1 && !query.$or[0].isPublic) {
      return res.json([]);
    }
    
    if (category && category !== "") {
      query.category = category;
    }

    const templates = await Template.find(query)
      .populate("createdBy", "name email")
      .sort({ usageCount: -1 });
    res.json(templates);
  } catch (error: any) {
    console.error("Template error:", error);
    res.status(500).json({ message: error.message || "Failed to fetch templates" });
  }
};

export const createTemplate = async (req: any, res: Response) => {
  try {
    const { name, description, content, category } = req.body;
    const template = await Template.create({
      name,
      description,
      content,
      category: category || "custom",
      createdBy: req.user._id,
    });

    res.status(201).json(template);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const useTemplate = async (req: any, res: Response) => {
  try {
    const { templateId } = req.params;
    const template = await Template.findById(templateId);
    if (!template) {
      return res.status(404).json({ message: "Template not found" });
    }

    // Check access
    if (!template.isPublic && template.createdBy && template.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    template.usageCount += 1;
    await template.save();

    res.json({ content: template.content, name: template.name });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

