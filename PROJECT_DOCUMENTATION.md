# 🚀 Taskora - Professional Task Management System

Taskora is a high-performance, modern Task and Project Management platform designed for agencies, teams, and freelancers. It provides a seamless experience for tracking tasks, managing team communications, and overseeing project finances in a professional environment.

---

## 🏗️ System Architecture & Tech Stack

Taskora is built with a state-of-the-art tech stack to ensure speed, security, and scalability:

*   **Frontend**: [Next.js 15+](https://nextjs.org/) (App Router) for high-performance server-side rendering and smooth client-side navigation.
*   **Styling**: [Tailwind CSS 4.0](https://tailwindcss.com/) with a custom design system supporting dynamic primary colors and glassmorphism.
*   **Animations**: [Framer Motion](https://www.framer.com/motion/) for premium, fluid UI transitions.
*   **Database**: [MySQL](https://www.mysql.com/) managed via [Prisma ORM](https://www.prisma.io/).
*   **Authentication**: [NextAuth.js](https://next-auth.js.org/) for robust session management and Role-Based Access Control (RBAC).
*   **Communication**: Integrated [Nodemailer](https://nodemailer.com/) for email notifications and broadcast messaging.
*   **Languages**: Multi-language support (English & Af-Soomaali) built into the core.

---

## 🔥 Key Features

### 1. 📊 Advanced Dashboard
*   **Real-time Insights**: Overview of total projects, tasks, and completion rates.
*   **Dynamic Visualizations**: Professional charts (Bar, Area, Pie) that adapt to the system's primary theme color.
*   **Role-Specific Views**: Admins, Managers, and Team Members see data relevant to their level of authority.

### 2. 📋 Project & Task Management
*   **Project Lifecycle**: Track projects from "Planning" to "Completed" with budget tracking.
*   **Task Engine**: Create, assign, and prioritize tasks (Low, Medium, High, Critical).
*   **Task Details**: Deep-dive views for each task with status history and metadata.
*   **Team Assignment**: Direct assignment of tasks to specific team members.

### 3. 💬 Messaging & Notifications
*   **Broadcast Messaging**: Send global announcements to the entire team.
*   **Direct Mail**: Send private, secure emails to individual members from the interface.
*   **In-App Alerts**: Real-time notification bell for system updates and task assignments.

### 4. 🎨 Premium Appearance Settings
*   **Dynamic Theme Engine**: Switch between Light and Dark modes instantly.
*   **Accent Color Customizer**: Users can choose from preset colors (Orange, Blue, Emerald, etc.) or input a **Custom Hex Code** that propagates throughout the entire UI.
*   **Glassmorphism Effects**: Modern blur and gradient aesthetics for a high-end feel.

### 5. 🌍 Multi-Language (Internationalization)
*   **English (Default)**: Full coverage for international teams.
*   **Af-Soomaali**: High-quality translation for the Somali market, including greetings, statistics, and menu items.

---

## 🔐 Security & User Management
*   **Role-Based Access (RBAC)**:
    *   **ADMIN**: Full control over projects, finances, team creation, and system settings.
    *   **MANAGER**: Project overseeing, task assignment, and messaging.
    *   **TEAM_MEMBER**: Task updates and personal profile management.
*   **Profile Security**: Password hashing with `bcrypt` and secure profile data management (Bio, Phone, etc.).

---

## 📂 Project Structure

```text
/src
  /app           - Next.js App Router (Pages, API Routes)
  /components    - Reusable UI Components (Sidebar, Charts, Modals)
  /generated     - Automatically generated Prisma client
  /lib           - Utility functions (Database config, Translations, Mail)
/prisma          - Database schema and migrations
/public          - Static assets and icons
```

---

## 🛠️ Setup & Installation

1.  **Clone & Install**:
    ```bash
    npm install
    ```

2.  **Environment Setup**:
    Create a `.env` file with the following:
    ```env
    DATABASE_URL="mysql://user:pass@localhost:3306/task_manager_db"
    NEXTAUTH_SECRET="your-secret-key"
    NEXTAUTH_URL="http://localhost:3002"
    
    SMTP_HOST="smtp.example.com"
    SMTP_USER="user@example.com"
    SMTP_PASS="password"
    ```

3.  **Database Migration**:
    ```bash
    npx prisma db push
    npx prisma generate
    ```

4.  **Run Development Server**:
    ```bash
    npm run dev
    ```

---

## 📈 Future Roadmap
*   **File Attachments**: Upload PDFs/Images directly to task comments.
*   **Real-time Chat**: WebSocket-based instant messaging.
*   **Reporting Suite**: Exportable PDF/Excel reports for financial data.

---
© 2026 Taskora - Build with ❤️ for Maximum Productivity.
