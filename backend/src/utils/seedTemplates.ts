import { Template } from "../models/template.model";

export const seedTemplates = async () => {
  try {
    const count = await Template.countDocuments();
    if (count > 0) {
      console.log("Templates already exist, skipping seed");
      return;
    }

    const templates = [
      {
        name: "Meeting Notes",
        description: "Template for taking meeting notes",
        content: "<h1>Meeting Notes</h1><p><strong>Date:</strong> </p><p><strong>Attendees:</strong> </p><h2>Agenda</h2><ul><li></li></ul><h2>Action Items</h2><ul><li></li></ul><h2>Notes</h2><p></p>",
        category: "meeting",
        isPublic: true,
      },
      {
        name: "Todo List",
        description: "Simple todo list template",
        content: "<h1>Todo List</h1><ul><li><input type='checkbox'> Task 1</li><li><input type='checkbox'> Task 2</li><li><input type='checkbox'> Task 3</li></ul>",
        category: "todo",
        isPublic: true,
      },
      {
        name: "Daily Journal",
        description: "Template for daily journaling",
        content: "<h1>Daily Journal</h1><p><strong>Date:</strong> </p><h2>What went well today?</h2><p></p><h2>What could be improved?</h2><p></p><h2>Tomorrow's goals</h2><ul><li></li></ul>",
        category: "journal",
        isPublic: true,
      },
      {
        name: "Project Plan",
        description: "Template for project planning",
        content: "<h1>Project Plan</h1><h2>Overview</h2><p></p><h2>Goals</h2><ul><li></li></ul><h2>Timeline</h2><p></p><h2>Resources</h2><ul><li></li></ul><h2>Notes</h2><p></p>",
        category: "project",
        isPublic: true,
      },
    ];

    await Template.insertMany(templates);
    console.log("Default templates seeded successfully");
  } catch (error) {
    console.error("Error seeding templates:", error);
  }
};

