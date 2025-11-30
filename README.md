# Collaborative Notes - Production-Ready Real-Time Editor

A full-stack collaborative note-taking application with real-time synchronization, version history, sharing, and advanced features.

## 🚀 Features

### Core Features
- ✅ **User Authentication** - JWT-based auth with register/login
- ✅ **CRUD Notes** - Create, read, update, delete notes
- ✅ **Real-Time Collaboration** - Multiple users editing simultaneously via Socket.io
- ✅ **Rich Text Editor** - TipTap editor with formatting options
- ✅ **Auto-Save** - Automatic saving with debouncing
- ✅ **Live Presence** - See who's editing in real-time

### Advanced Features
- ✅ **Version History** - Time-travel through note versions with restore capability
- ✅ **Live Cursor Tracking** - See collaborators' cursor positions in real-time
- ✅ **Advanced Sharing** - Shareable links with permissions (view/edit/admin), expiration, password protection
- ✅ **Real-Time Comments** - Threaded comments with resolve functionality
- ✅ **Note Templates** - Pre-built templates for quick note creation
- ✅ **Activity Feed** - Track all note activities and changes
- ✅ **Tags & Organization** - Tag notes for better organization
- ✅ **Advanced Search** - Search with filters (tags, archived status)
- ✅ **Collaborator Management** - Add/remove collaborators with permissions

## 🛠️ Tech Stack

### Frontend
- **React 19** + **TypeScript**
- **Redux Toolkit** - State management
- **TipTap** - Rich text editor
- **Socket.io Client** - Real-time communication
- **TailwindCSS** - Styling
- **Vite** - Build tool
- **React Router** - Routing

### Backend
- **Node.js** + **Express** + **TypeScript**
- **MongoDB** + **Mongoose** - Database
- **Socket.io** - Real-time server
- **JWT** - Authentication
- **bcrypt** - Password hashing

## 📦 Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- npm or yarn

### Backend Setup

```bash
cd backend
npm install

# Create .env file
MONGO_URI=mongodb://localhost:27017/collaborative-notes
JWT_SECRET=your-secret-key-change-this-in-production

npm run dev
```

Backend runs on `http://localhost:5000`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Notes
- `GET /api/notes` - Get all notes (with search, tags, archived filters)
- `GET /api/notes/:id` - Get single note
- `POST /api/notes` - Create note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note

### Version History
- `GET /api/notes/:id/versions` - Get all versions
- `GET /api/notes/:id/versions/:versionId` - Get specific version
- `POST /api/notes/:id/versions/:versionId/restore` - Restore version

### Sharing
- `POST /api/notes/:id/share` - Create share link
- `GET /api/notes/:id/shares` - Get all shares
- `GET /api/shared/:token` - Access shared note
- `PUT /api/shares/:shareId` - Update share
- `DELETE /api/shares/:shareId` - Delete share

### Comments
- `GET /api/notes/:id/comments` - Get comments
- `POST /api/notes/:id/comments` - Create comment
- `PUT /api/comments/:commentId` - Update comment
- `POST /api/comments/:commentId/resolve` - Resolve comment
- `DELETE /api/comments/:commentId` - Delete comment

### Templates
- `GET /api/templates` - Get templates
- `POST /api/templates` - Create template
- `POST /api/templates/:templateId/use` - Use template

### Activity
- `GET /api/activities` - Get activity feed

## 🔌 Socket Events

### Client → Server
- `note:join` - Join note room
- `note:leave` - Leave note room
- `note:update` - Update note content
- `note:cursorMove` - Update cursor position
- `note:typing` - Typing indicator

### Server → Client
- `note:updated` - Note content updated
- `note:saved` - Note auto-saved
- `note:userJoined` - User joined note
- `note:userLeft` - User left note
- `note:presence` - Current users in room
- `note:cursorMove` - Cursor position update
- `note:typing` - Typing indicator
- `comment:created` - Comment added
- `comment:updated` - Comment updated
- `comment:resolved` - Comment resolved
- `comment:deleted` - Comment deleted

## 🏗️ Project Structure

```
collaborative-notes/
├── backend/
│   ├── src/
│   │   ├── config/          # Database config
│   │   ├── controllers/      # Route controllers
│   │   ├── models/           # MongoDB models
│   │   ├── routes/           # Express routes
│   │   ├── sockets/          # Socket.io handlers
│   │   ├── middlewares/     # Auth middleware
│   │   └── utils/            # Utilities
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/              # API clients
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   ├── store/            # Redux store
│   │   ├── sockets/          # Socket client
│   │   └── types/            # TypeScript types
│   └── package.json
└── README.md
```

## 🎨 Key Features Explained

### Real-Time Collaboration
- Uses Socket.io rooms for note-based collaboration
- Debounced updates (500ms) to prevent spam
- Conflict-free editing with operational transforms
- Live cursor positions and typing indicators

### Version History
- Automatic version snapshots on save
- Time-travel UI to view past versions
- Restore any version (creates new version)
- Tracks who made changes and when

### Sharing System
- Token-based shareable links
- Permission levels (view/edit/admin)
- Expiration dates
- Password protection
- Public/private sharing

### Comments System
- Threaded comments
- Selection-based comments
- Resolve/unresolve functionality
- Real-time comment updates

## 🚀 Deployment

### Backend
1. Set environment variables
2. Build: `npm run build`
3. Start: `npm start`

### Frontend
1. Set `VITE_BACKEND_URL` environment variable
2. Build: `npm run build`
3. Serve `dist/` folder

## 📝 Environment Variables

### Backend (.env)
```
MONGO_URI=mongodb://localhost:27017/collaborative-notes
JWT_SECRET=your-secret-key-change-this-in-production
```

### Frontend (.env)
```
VITE_BACKEND_URL=http://localhost:5000
```

## 🔒 Security Features
- JWT authentication
- Password hashing with bcrypt
- Protected routes (frontend & backend)
- Input validation
- CORS configuration
- Secure token generation for shares

## 🎯 Future Enhancements
- [ ] Offline-first with IndexedDB
- [ ] Export to PDF/Markdown
- [ ] CRDT implementation for conflict-free editing
- [ ] Image uploads
- [ ] Dark mode
- [ ] Mobile app
- [ ] AI-powered features

## 📄 License
ISC

## 👤 Author
Built for interview demonstration

---

**Note**: This is a production-ready demonstration project showcasing advanced full-stack development skills including real-time systems, state management, and modern web technologies.

