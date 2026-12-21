<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,45:6c63ff,100:00d4ff&height=260&section=header&text=ClientFlow&fontSize=64&fontColor=ffffff&animation=fadeIn&fontAlignY=36&desc=Freelancer%20CRM%20%26%20Invoice%20Studio&descAlignY=58&descSize=19&descColor=e0e7ff" width="100%" alt="ClientFlow" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=21&pause=900&color=00D4FF&center=true&vCenter=true&width=760&lines=Clients%2C+projects+and+payments+%E2%80%94+finally+organized;Drag-and-drop+Kanban+project+pipeline;Professional+PDF+invoices+in+one+click;Built+with+MongoDB%2C+Express%2C+React+%26+Node.js" alt="ClientFlow introduction" />

<br />

![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-6c63ff?style=for-the-badge)

</div>

---

## 💼 What is ClientFlow?

Freelancers manage clients, projects, deadlines, and payments across WhatsApp chats, notebooks, and spreadsheets. **ClientFlow** brings everything into one beautiful dashboard: a client CRM, a drag-and-drop project pipeline, task and time tracking, and a professional invoice studio with PDF export.

## ✨ Features

- 🔐 **JWT authentication** with hashed passwords — every record is user-owned
- 👥 **Client CRM** — contacts, companies, notes, and instant search
- 🗂️ **Kanban pipeline** — drag projects through Lead → In Progress → Review → Delivered → Paid (dnd-kit)
- 🔎 **Search & filters** by project, client, status, and priority
- ✅ **Tasks per project** with due dates and one-click completion
- ⏱️ **Time tracking** — log minutes and see total time per project
- 🧾 **Invoice studio** — line items, tax, due dates, draft/sent/paid status, automatic **overdue** detection
- 📄 **PDF invoices** generated in the browser with jsPDF
- 📊 **Dashboard analytics** — earnings, pending/overdue amounts, upcoming deadlines, monthly revenue chart and project-status chart (Recharts)
- 🌱 **Demo seed data** so the app looks alive in seconds
- 🧪 **Unit tests** for invoice totals, overdue logic, and dashboard summaries

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS, dnd-kit, Recharts, jsPDF, Axios |
| Backend | Node.js, Express, JWT, bcryptjs |
| Database | MongoDB, Mongoose |
| Testing | Node.js built-in test runner |

## 🏗️ Architecture

```mermaid
flowchart LR
    Freelancer["💼 Freelancer"] --> React["⚛️ React + TypeScript<br/>Kanban · Dashboard · Invoices"]
    React -->|JWT + REST API| Express["🚀 Express API<br/>Auth · Clients · Projects · Tasks · Invoices"]
    Express --> Finance["🧮 Finance Engine<br/>Invoice Totals · Overdue Logic · Summaries"]
    Express --> Mongo[("🍃 MongoDB<br/>Users · Clients · Projects · Tasks · Invoices")]
    React --> PDF["📄 jsPDF<br/>Invoice PDF Export"]
```

## 📁 Project Structure

```text
clientflow-mern/
├── client/          # React + TypeScript frontend
│   └── src/
│       ├── components/
│       ├── context/
│       └── pages/
├── server/          # Express API
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       └── utils/   # finance logic + tests
└── docker-compose.yml
```

## 🚀 Getting Started

### 1. Clone and install

```bash
git clone https://github.com/MuhammadDanyal12/clientflow-mern.git
cd clientflow-mern
npm install
npm run install:all
```

### 2. Start MongoDB

Use MongoDB Atlas, a local MongoDB installation, or Docker:

```bash
docker compose up -d
```

### 3. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Change `JWT_SECRET` in `server/.env` to a long random value.

### 4. Seed demo data (optional)

```bash
npm run seed
```

Demo login:

```text
Email:    demo@clientflow.dev
Password: demo1234
```

### 5. Run the app

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health check: http://localhost:5000/api/health

## 🔌 API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and receive a JWT |
| GET | `/api/auth/me` | Get the current user |
| GET/POST | `/api/clients` | List / create clients |
| PUT/DELETE | `/api/clients/:id` | Update / delete a client |
| GET/POST | `/api/projects` | List / create projects |
| PUT/DELETE | `/api/projects/:id` | Update / delete a project |
| PATCH | `/api/projects/:id/status` | Move a project on the Kanban board |
| POST | `/api/projects/:id/time` | Log tracked minutes |
| GET/POST | `/api/tasks?project=<id>` | List / create project tasks |
| PUT/DELETE | `/api/tasks/:id` | Update / delete a task |
| PATCH | `/api/tasks/:id/toggle` | Toggle task completion |
| GET/POST | `/api/invoices` | List / create invoices |
| PUT/DELETE | `/api/invoices/:id` | Update / delete an invoice |
| GET | `/api/dashboard` | Earnings, pipeline, deadlines, charts data |

All data endpoints require an `Authorization: Bearer <token>` header and only ever return the signed-in user's records.

## 🧪 Tests

```bash
npm test
```

## ☁️ Deployment

- **Frontend:** Vercel — root directory `client`, build command `npm run build`, output `dist`. Set `VITE_API_URL` to your deployed API URL ending in `/api`.
- **Backend:** Render or Railway — root directory `server`, start command `npm start`. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and `PORT`.
- **Database:** MongoDB Atlas.

## 🗺️ Roadmap

- [ ] Email invoices and payment reminders to clients
- [ ] Online payments with Stripe
- [ ] Client portal with project progress view
- [ ] Recurring invoices and expense tracking
- [ ] Multi-currency support and reports export

## 👨‍💻 Author

**Muhammad Danyal** — BS Computer Science student at CUSIT, Peshawar · MERN stack developer

- GitHub: [@MuhammadDanyal12](https://github.com/MuhammadDanyal12)

## 📄 License

MIT

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:00d4ff,55:6c63ff,100:0f172a&height=120&section=footer&animation=fadeIn" width="100%" alt="Footer" />

</div>
