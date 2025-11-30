import React, { useEffect, useState } from "react";
import { getTemplates, useTemplate, type Template } from "../api/templateApi";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../store/hooks";
import { addNote } from "../store/slices/notesSlice";
import { createNoteApi } from "../api/notesApi";

interface TemplatesModalProps {
  onClose: () => void;
}

export default function TemplatesModal({ onClose }: TemplatesModalProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>("");
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  useEffect(() => {
    loadTemplates();
  }, [category]);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await getTemplates(category || undefined);
      setTemplates(data);
    } catch (error) {
      console.error("Failed to load templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const buildStructuredContent = (template: Template, rawContent: string) => {
    switch (template.category) {
      case "meeting":
        return `
          <h1>Meeting Notes</h1>
          <div class="template-section">
            <div class="template-section-header">Overview</div>
            <div class="template-field">
              <span class="template-label">Date</span>
              <span class="template-value">__________________________</span>
            </div>
            <div class="template-field">
              <span class="template-label">Time</span>
              <span class="template-value">__________________________</span>
            </div>
            <div class="template-field">
              <span class="template-label">Attendees</span>
              <span class="template-multiline">Name 1, Name 2, Name 3</span>
            </div>
          </div>

          <div class="template-section">
            <div class="template-section-header">Agenda</div>
            <ul class="template-list">
              <li>Topic 1</li>
              <li>Topic 2</li>
              <li>Topic 3</li>
            </ul>
          </div>

          <div class="template-section">
            <div class="template-section-header">Discussion Notes</div>
            <p class="template-note-line">• </p>
            <p class="template-note-line">• </p>
            <p class="template-note-line">• </p>
          </div>

          <div class="template-section">
            <div class="template-section-header">Action Items</div>
            <table class="template-table">
              <thead>
                <tr>
                  <th>Action Item</th>
                  <th>Owner</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Define next steps</td>
                  <td>Owner name</td>
                  <td>YYYY-MM-DD</td>
                  <td>Pending</td>
                </tr>
                <tr>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        `;
      case "todo":
        return `
          <h1>Todo List</h1>
          <div class="template-section">
            <div class="template-section-header">Today</div>
            <ul class="template-list template-list-checkbox">
              <li><input type="checkbox"> Task 1</li>
              <li><input type="checkbox"> Task 2</li>
              <li><input type="checkbox"> Task 3</li>
            </ul>
          </div>
          <div class="template-section">
            <div class="template-section-header">This Week</div>
            <ul class="template-list template-list-checkbox">
              <li><input type="checkbox"> Task 4</li>
              <li><input type="checkbox"> Task 5</li>
            </ul>
          </div>
        `;
      case "journal":
        return `
          <h1>Daily Journal</h1>
          <div class="template-section">
            <div class="template-field">
              <span class="template-label">Date</span>
              <span class="template-value">__________________________</span>
            </div>
          </div>
          <div class="template-section">
            <div class="template-section-header">What went well today?</div>
            <p class="template-note-line">• </p>
            <p class="template-note-line">• </p>
          </div>
          <div class="template-section">
            <div class="template-section-header">What could be improved?</div>
            <p class="template-note-line">• </p>
            <p class="template-note-line">• </p>
          </div>
          <div class="template-section">
            <div class="template-section-header">Tomorrow's goals</div>
            <ul class="template-list">
              <li>Goal 1</li>
              <li>Goal 2</li>
            </ul>
          </div>
        `;
      case "project":
        return `
          <h1>Project Plan</h1>
          <div class="template-section">
            <div class="template-section-header">Overview</div>
            <p class="template-paragraph">Short description of the project, background and context.</p>
          </div>
          <div class="template-section">
            <div class="template-section-header">Goals</div>
            <ul class="template-list">
              <li>Goal 1</li>
              <li>Goal 2</li>
            </ul>
          </div>
          <div class="template-section">
            <div class="template-section-header">Timeline</div>
            <p class="template-paragraph">Milestones and key dates.</p>
          </div>
          <div class="template-section">
            <div class="template-section-header">Resources</div>
            <ul class="template-list">
              <li>Person / Team</li>
              <li>Tool / Budget</li>
            </ul>
          </div>
          <div class="template-section">
            <div class="template-section-header">Notes</div>
            <p class="template-note-line">• </p>
            <p class="template-note-line">• </p>
          </div>
        `;
      default:
        return rawContent;
    }
  };

  const handleUseTemplate = async (template: Template) => {
    try {
      const { content, name } = await useTemplate(template._id);
      const structuredContent = buildStructuredContent(template, content);
      const note = await createNoteApi({ title: name, content: structuredContent });
      dispatch(addNote(note));
      navigate(`/notes/${note._id}`);
      onClose();
    } catch (error) {
      alert("Failed to create note from template");
    }
  };

  const categories = [
    { value: "", label: "All" },
    { value: "meeting", label: "Meeting Notes" },
    { value: "todo", label: "Todo Lists" },
    { value: "journal", label: "Journal" },
    { value: "project", label: "Project" },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col border border-white/20">
        <div className="p-6 border-b border-gray-200/50 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-1">Note Templates</h2>
            <p className="text-sm text-gray-600">Choose a template to get started quickly</p>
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
          <div className="mb-6 flex gap-2 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className={`px-5 py-2.5 rounded-xl font-medium transition-all ${
                  category === cat.value
                    ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg"
                    : "glass text-gray-700 hover:bg-white/90"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="text-gray-600">Loading templates...</p>
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-lg">No templates found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((template) => (
                <div
                  key={template._id}
                  className="glass rounded-xl p-6 cursor-pointer card-hover border border-white/20 group"
                  onClick={() => handleUseTemplate(template)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-bold text-xl text-gray-800 group-hover:text-blue-600 transition-colors">
                      {template.name}
                    </h3>
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-400 rounded-lg flex items-center justify-center flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </div>
                  </div>
                  {template.description && (
                    <p className="text-sm text-gray-600 mb-4 leading-relaxed">{template.description}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                      {template.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      {template.usageCount} uses
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

