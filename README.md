# ARCHIFY
### Construction Management System

ARCHIFY is a full-stack web application designed to manage residential and commercial construction projects through a centralized platform. It connects clients, architects, civil engineers, contractors, workers and system administrators within a role-based construction management environment.

The application supports project planning, team coordination, building plan management, milestone tracking, workforce attendance, wage management, material inventory, construction payments, consultations, notifications, professional portfolios and project reporting.

ARCHIFY also includes machine learning and data-driven estimation modules for construction cost estimation, project delay risk prediction, material quantity estimation and construction bidding prediction.

## 1. Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4, CSS |
| UI Libraries | Lucide React, Motion |
| Backend | Python 3.11, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Migrations | Alembic |
| Authentication | JWT-based authentication |
| Password Security | Password hashing |
| Machine Learning | scikit-learn, NumPy, Pandas |
| Model Serialization | Joblib |
| Excel Processing | OpenPyXL |
| API Documentation | Swagger UI, OpenAPI |
| Version Control | Git and GitHub |
| Development Environment | Visual Studio Code |
| Supported Development Platforms | macOS and Windows |

## 2. Application Features

### 2.1 Authentication and Role-Based Access

ARCHIFY provides registration, login and role-based access for six user categories:

- **Client:** Creates construction projects, monitors progress, reviews building plans and coordinates with assigned professionals.
- **Architect:** Participates in assigned projects, manages architectural plans, collaborates with project teams and maintains a professional portfolio.
- **Civil Engineer:** Monitors construction progress, project milestones, materials, workforce activity and project execution.
- **Contractor:** Coordinates construction activities, manages workers, materials, attendance and wages.
- **Worker:** Accesses a dedicated dashboard to view assigned work-related information.
- **Administrator:** Manages platform users, monitors projects, reviews system statistics and accesses administrative activity logs.

Authentication uses access tokens, with authorization enforced through backend role and project-access checks.

### 2.2 Project Management

- Create and manage construction projects.
- Edit project information.
- View project details.
- Assign relevant project professionals.
- Track project status and progress.
- Record project budgets and actual costs.
- Monitor construction activities through role-specific dashboards.

### 2.3 Building Plan Management

- Upload construction plan documents.
- Associate plans with construction projects.
- Access plans through project-specific workflows.
- Review submitted plans.
- Maintain building plan review history.
- Support project coordination through plan approval workflows.

### 2.4 Milestone and Site Progress Tracking

- Create construction milestones.
- Update milestone details and status.
- Track milestone completion percentages.
- Record construction site updates.
- View project-specific progress information.
- Monitor project development through progress dashboards.

### 2.5 Worker and Attendance Management

- Manage construction workers.
- Associate workers with projects.
- Maintain worker information.
- Record worker attendance.
- Manage attendance-related work units.
- Track worker wages, payments and outstanding balances.
- Provide a dedicated worker self-service interface.

### 2.6 Material and Inventory Management

- Maintain construction material records.
- Record material quantities and units.
- Monitor available stock.
- Identify low-stock and out-of-stock materials.
- Record material consumption.
- Track material usage costs.
- Monitor project-specific inventory.

### 2.7 Payment Management

- View and manage construction-related payment information.
- Monitor project financial records.
- Track payment status.
- Support project-level financial visibility.

### 2.8 Consultations and Communication

- Manage project consultation requests.
- Coordinate communication between project participants.
- Exchange project-related messages.
- Maintain consultation information.
- Support project collaboration.

### 2.9 Notifications

- View role-relevant notifications.
- Access project-related updates.
- Track application notifications through the notification dashboard.

### 2.10 Professional Portfolios and Reviews

- Create professional portfolio entries.
- Associate portfolio work with projects.
- View professional work records.
- Update and delete permitted portfolio entries.
- Submit project-related professional reviews.
- View ratings and feedback.

### 2.11 Reports and Analytics

- View project summary reports.
- Monitor project progress and expenditure.
- Review milestone statistics.
- Analyze workforce attendance and wages.
- Review material inventory and usage.
- Export project reports in CSV format.

### 2.12 Administrator Dashboard

The administrator workspace provides:

- Platform user statistics.
- Active and inactive account counts.
- User distribution by role.
- Project statistics and status distribution.
- User activation and deactivation.
- Project monitoring.
- Administrator activity history.
- Search, filtering and paginated record loading.

## 3. Prediction and Estimation Modules

ARCHIFY includes four construction-related prediction and estimation modules.

### 3.1 Residential Construction Cost Estimation

Estimates residential construction costs using inputs such as:

- City
- Built-up area
- Rate per square foot
- Number of floors
- Contingency percentage
- Additional costs

The module generates an estimated cost breakdown using a rate-based calculation approach.

### 3.2 Construction Delay Risk Prediction

Uses a trained machine learning model to assess the risk of project delays based on project characteristics.

Inputs include planned duration, project progress, budget usage, workforce availability, safety incidents, material availability, equipment availability, supplier delays, weather risk and project complexity.

The module provides a predicted delay-risk classification and probability.

### 3.3 Construction Material Estimation

Estimates construction material requirements based on:

- Floor area
- Building function
- Structural type
- Region

The module uses construction material intensity data and generates estimated material quantities across different estimation ranges.

### 3.4 Construction Bidding Prediction

Uses a trained machine learning model to estimate construction bid values from project and bidding characteristics, including:

- Bid year and month
- Pay item information
- Quantity-related features
- Project location
- Job category

Prediction outputs are estimates derived from their underlying models or calculation methods. They should not be treated as final engineering quotations, contractual bids or guaranteed project outcomes.

## 4. System Architecture

ARCHIFY follows a layered application architecture.

```text
User
  |
  v
Next.js Frontend
  |
  | HTTP / REST API
  v
FastAPI Backend
  |
  +-- Authentication and Authorization
  |
  +-- API Routes
  |
  +-- Services
  |
  +-- Repositories
  |     |
  |     v
  |  PostgreSQL Database
  |
  +-- File Storage
  |
  +-- Prediction Services
        |
        +-- Residential Cost Estimation
        +-- Construction Delay Prediction
        +-- Material Estimation
        +-- Construction Bidding Prediction
```

### Backend Architecture

The backend is organized into these layers:

| Layer | Responsibility |
|---|---|
| `api` | Defines REST endpoints and request handling |
| `schemas` | Validates request and response data |
| `services` | Implements application business logic |
| `repositories` | Handles database access |
| `models` | Defines SQLAlchemy database entities |
| `core` | Manages configuration and security |
| `db` | Manages database connections |
| `migrations` | Maintains database schema revisions |

## 5. Project Directory Structure

```text
archify-construction-management-system/
|
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin.py
│   │   │   ├── attendance.py
│   │   │   ├── auth.py
│   │   │   ├── bidding_predictions.py
│   │   │   ├── building_plans.py
│   │   │   ├── consultations.py
│   │   │   ├── delay_predictions.py
│   │   │   ├── dependencies.py
│   │   │   ├── material_estimations.py
│   │   │   ├── material_usage.py
│   │   │   ├── materials.py
│   │   │   ├── messages.py
│   │   │   ├── milestones.py
│   │   │   ├── notifications.py
│   │   │   ├── portfolios.py
│   │   │   ├── projects.py
│   │   │   ├── reports.py
│   │   │   ├── residential_predictions.py
│   │   │   ├── reviews.py
│   │   │   ├── routes.py
│   │   │   ├── site_updates.py
│   │   │   ├── users.py
│   │   │   ├── wages.py
│   │   │   ├── worker_self.py
│   │   │   └── workers.py
│   │   │
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   │
│   │   ├── db/
│   │   │   ├── base.py
│   │   │   └── session.py
│   │   │
│   │   ├── models/
│   │   │   ├── admin_activity_log.py
│   │   │   ├── attendance.py
│   │   │   ├── building_plan.py
│   │   │   ├── building_plan_review.py
│   │   │   ├── consultation.py
│   │   │   ├── material.py
│   │   │   ├── material_usage.py
│   │   │   ├── message.py
│   │   │   ├── milestone.py
│   │   │   ├── notification.py
│   │   │   ├── portfolio.py
│   │   │   ├── project.py
│   │   │   ├── review.py
│   │   │   ├── site_update.py
│   │   │   ├── user.py
│   │   │   ├── wage.py
│   │   │   └── worker.py
│   │   │
│   │   ├── repositories/
│   │   │   ├── attendance_repository.py
│   │   │   ├── building_plan_repository.py
│   │   │   ├── building_plan_review_repository.py
│   │   │   ├── consultation_repository.py
│   │   │   ├── material_repository.py
│   │   │   ├── material_usage_repository.py
│   │   │   ├── message_repository.py
│   │   │   ├── milestone_repository.py
│   │   │   ├── notification_repository.py
│   │   │   ├── portfolio_repository.py
│   │   │   ├── project_repository.py
│   │   │   ├── review_repository.py
│   │   │   ├── site_update_repository.py
│   │   │   ├── user_repository.py
│   │   │   ├── wage_repository.py
│   │   │   └── worker_repository.py
│   │   │
│   │   ├── schemas/
│   │   │   ├── admin.py
│   │   │   ├── attendance.py
│   │   │   ├── auth.py
│   │   │   ├── bidding_prediction.py
│   │   │   ├── building_plan.py
│   │   │   ├── building_plan_review.py
│   │   │   ├── consultation.py
│   │   │   ├── delay_prediction.py
│   │   │   ├── material.py
│   │   │   ├── material_estimation.py
│   │   │   ├── material_usage.py
│   │   │   ├── message.py
│   │   │   ├── milestone.py
│   │   │   ├── notification.py
│   │   │   ├── portfolio.py
│   │   │   ├── project.py
│   │   │   ├── reports.py
│   │   │   ├── residential_prediction.py
│   │   │   ├── review.py
│   │   │   ├── site_update.py
│   │   │   ├── wage.py
│   │   │   └── worker.py
│   │   │
│   │   ├── services/
│   │   │   ├── admin_service.py
│   │   │   ├── attendance_service.py
│   │   │   ├── auth_service.py
│   │   │   ├── bidding_prediction_service.py
│   │   │   ├── building_plan_service.py
│   │   │   ├── consultation_service.py
│   │   │   ├── delay_prediction_service.py
│   │   │   ├── material_estimation_service.py
│   │   │   ├── material_service.py
│   │   │   ├── material_usage_service.py
│   │   │   ├── message_service.py
│   │   │   ├── milestone_service.py
│   │   │   ├── notification_service.py
│   │   │   ├── portfolio_service.py
│   │   │   ├── project_service.py
│   │   │   ├── report_service.py
│   │   │   ├── residential_prediction_service.py
│   │   │   ├── review_service.py
│   │   │   ├── site_update_service.py
│   │   │   ├── wage_service.py
│   │   │   └── worker_service.py
│   │   │
│   │   └── main.py
│   │
│   ├── migrations/
│   │   ├── versions/
│   │   ├── env.py
│   │   ├── README
│   │   └── script.py.mako
│   │
│   ├── scripts/
│   │   └── create_dev_admin.py
│   │
│   ├── storage/
│   │   └── plans/
│   │
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/
│   │   │   │   ├── page.tsx
│   │   │   │   └── admin.css
│   │   │   │
│   │   │   ├── dashboard/
│   │   │   │   ├── consultations/
│   │   │   │   ├── materials/
│   │   │   │   ├── milestones/
│   │   │   │   ├── notifications/
│   │   │   │   ├── payments/
│   │   │   │   ├── plans/
│   │   │   │   ├── portfolio/
│   │   │   │   ├── predictions/
│   │   │   │   ├── projects/
│   │   │   │   │   ├── [id]/
│   │   │   │   │   │   ├── edit/
│   │   │   │   │   │   ├── progress/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── reports/
│   │   │   │   ├── workers/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── dashboard.css
│   │   │   │   ├── client-dashboard.css
│   │   │   │   ├── architect-dashboard.css
│   │   │   │   ├── civil-engineer-dashboard.css
│   │   │   │   ├── contractor-dashboard.css
│   │   │   │   └── remaining.css
│   │   │   │
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── worker/
│   │   │   │   ├── page.tsx
│   │   │   │   └── worker-dashboard.css
│   │   │   ├── auth.css
│   │   │   ├── globals.css
│   │   │   ├── landing.css
│   │   │   ├── icon.svg
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   │
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   └── auth-shell.tsx
│   │   │   ├── dashboard/
│   │   │   │   ├── architect-dashboard.tsx
│   │   │   │   ├── civil-engineer-dashboard.tsx
│   │   │   │   ├── client-dashboard.tsx
│   │   │   │   ├── contractor-dashboard.tsx
│   │   │   │   ├── sidebar.tsx
│   │   │   │   └── topbar.tsx
│   │   │   └── ui/
│   │   │       └── reveal.tsx
│   │   │
│   │   ├── lib/
│   │   │   ├── api.ts
│   │   │   └── auth-storage.ts
│   │   │
│   │   └── types/
│   │       ├── auth.ts
│   │       ├── building-plan.ts
│   │       └── project.ts
│   │
│   ├── .env.example
│   ├── eslint.config.mjs
│   ├── next.config.ts
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.mjs
│   ├── README.md
│   └── tsconfig.json
│
├── ml/
│   ├── cost_prediction/
│   │   ├── bidding/
│   │   │   ├── data/
│   │   │   │   ├── raw/
│   │   │   │   └── processed/
│   │   │   ├── models/
│   │   │   │   ├── construction_bidding_v2.joblib
│   │   │   │   └── construction_bidding_v2_metadata.json
│   │   │   ├── reports/
│   │   │   └── src/
│   │   │       ├── inference.py
│   │   │       ├── preprocessing.py
│   │   │       └── train.py
│   │   │
│   │   ├── residential/
│   │   │   ├── data/
│   │   │   │   └── construction_rates.csv
│   │   │   └── src/
│   │   │       └── estimate.py
│   │   │
│   │   └── scripts/
│   │       └── inspect_datasets.py
│   │
│   ├── delay_prediction/
│   │   ├── data/
│   │   ├── models/
│   │   │   ├── construction_delay_risk_v1.joblib
│   │   │   └── construction_delay_risk_v1_metadata.json
│   │   ├── reports/
│   │   └── src/
│   │       ├── inference.py
│   │       └── train.py
│   │
│   ├── material_estimation/
│   │   ├── data/
│   │   │   └── material_intensity.xlsx
│   │   └── src/
│   │       └── inference.py
│   │
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

Python package initialization files (`__init__.py`) are present where required. Local development directories such as `.venv`, `node_modules`, `.next`, caches and generated files are excluded from this structure.

The `frontend/public` directory is not required for the current application. The ARCHIFY favicon is stored at `frontend/src/app/icon.svg`.

## 6. Prerequisites

Install the following software before running ARCHIFY.

| Software | Requirement |
|---|---|
| Python | 3.11 recommended |
| Node.js | A supported LTS version compatible with Next.js 16 |
| npm | Included with Node.js |
| PostgreSQL | PostgreSQL 17 or compatible |
| Git | Required for cloning and version control |
| VS Code | Recommended development editor |

Confirm the installations:

```bash
python --version
node --version
npm --version
git --version
```

PostgreSQL must be installed, configured and running before starting the backend.

## 7. macOS Setup

### 7.1 Install Required Software

Install Git, Node.js, Python 3.11 and PostgreSQL.

If Homebrew is available, the development tools can be installed with:

```bash
brew install git node python@3.11 postgresql@17
```

Start PostgreSQL:

```bash
brew services start postgresql@17
```

Check the database service:

```bash
brew services list
```

Ensure Python 3.11 is available:

```bash
python3.11 --version
```

If Homebrew installed PostgreSQL outside the default PATH, add its `bin` directory to your shell PATH following Homebrew's installation instructions.

### 7.2 Clone the Repository

Open Terminal and navigate to the preferred development directory:

```bash
cd ~/Downloads
```

Clone the project using the repository URL provided by the maintainer:

```bash
git clone <repository-url>
```

Open the project:

```bash
cd archify-construction-management-system
code .
```

The `code .` command requires the VS Code shell command to be installed. Alternatively, open the folder manually in VS Code.

### 7.3 Configure PostgreSQL

Connect to PostgreSQL:

```bash
psql postgres
```

Create a database role and database if they do not already exist.

For example:

```sql
CREATE USER archify_user WITH PASSWORD 'replace_with_a_secure_password';
CREATE DATABASE archify_db OWNER archify_user;
```

Exit PostgreSQL:

```sql
\q
```

The database name and credentials are examples. Set the actual values in `backend/.env` according to the project's configuration template.

### 7.4 Create the Backend Virtual Environment

From the project root:

```bash
cd backend
python3.11 -m venv .venv
```

Activate the environment:

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
python -m pip install -r requirements.txt
```

Verify the installation:

```bash
python -m pip check
```

### 7.5 Configure Backend Environment Variables

Create the local environment file:

```bash
cp .env.example .env
```

Open `backend/.env` and configure the database connection, application secrets and other settings using the variable names supplied in `.env.example`.

Do not commit `.env` to Git.

### 7.6 Apply Database Migrations

With PostgreSQL running and the virtual environment activated:

```bash
alembic upgrade head
```

Check the applied migration version:

```bash
alembic current
```

### 7.7 Start the Backend

Run:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Keep this terminal running while using the application.

### 7.8 Configure the Frontend

Open a second terminal from the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm ci
```

Create the frontend environment file:

```bash
cp .env.example .env.local
```

Ensure the frontend API URL points to the backend:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

### 7.9 Start the Frontend

Run:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## 8. Windows Setup

### 8.1 Install Required Software

Install the following applications:

1. Python 3.11 from the official Python website.
2. Node.js LTS from the official Node.js website.
3. PostgreSQL and pgAdmin from the official PostgreSQL website.
4. Git for Windows.
5. Visual Studio Code.

During Python installation, enable the option to add Python to PATH if available.

Verify the installations in PowerShell:

```powershell
py -3.11 --version
node --version
npm --version
git --version
```

### 8.2 Clone the Repository

Open PowerShell:

```powershell
cd $HOME\Downloads
```

Clone the project:

```powershell
git clone <repository-url>
```

Navigate into the project:

```powershell
cd archify-construction-management-system
```

Open the folder in VS Code:

```powershell
code .
```

### 8.3 Configure PostgreSQL

Start the PostgreSQL Windows service using Windows Services or the PostgreSQL installation tools.

Open pgAdmin or the PostgreSQL SQL Shell (`psql`).

Create a database user and database:

```sql
CREATE USER archify_user WITH PASSWORD 'replace_with_a_secure_password';
CREATE DATABASE archify_db OWNER archify_user;
```

Use these credentials when configuring the backend database connection.

### 8.4 Create the Backend Virtual Environment

From the project root:

```powershell
cd backend
py -3.11 -m venv .venv
```

Activate the virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, you can use the virtual environment's Python executable directly instead of changing execution policies.

Install dependencies:

```powershell
python -m pip install -r requirements.txt
```

Verify the packages:

```powershell
python -m pip check
```

The backend requirements contain a platform condition for `uvloop`, preventing its installation on Windows.

### 8.5 Configure Backend Environment Variables

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure the PostgreSQL connection and other application settings based on the supplied template.

### 8.6 Apply Database Migrations

Run:

```powershell
python -m alembic upgrade head
```

Verify:

```powershell
python -m alembic current
```

### 8.7 Run the Backend

Start FastAPI:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Open:

```text
http://127.0.0.1:8000/docs
```

### 8.8 Configure the Frontend

Open a second PowerShell terminal:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm ci
```

Create the environment file:

```powershell
Copy-Item .env.example .env.local
```

Configure:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

### 8.9 Start the Frontend

Run:

```powershell
npm run dev
```

Open:

```text
http://localhost:3000
```

## 9. Machine Learning Setup

The ML modules are located inside the `ml` directory.

For local development, the backend environment already includes the primary inference dependencies.

The separate ML requirements file can also be used to prepare a dedicated training environment.

### macOS

From the project root:

```bash
cd ml
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

### Windows

From the project root:

```powershell
cd ml
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### ML Module Organization

| Module | Main files |
|---|---|
| Residential cost estimation | `ml/cost_prediction/residential/src/estimate.py` |
| Construction bidding | `ml/cost_prediction/bidding/src/train.py`, `inference.py`, `preprocessing.py` |
| Delay prediction | `ml/delay_prediction/src/train.py`, `inference.py` |
| Material estimation | `ml/material_estimation/src/inference.py` |

### Model and Dataset Files

ARCHIFY uses these model and data artifacts:

```text
ml/cost_prediction/bidding/models/construction_bidding_v2.joblib

ml/delay_prediction/models/construction_delay_risk_v1.joblib

ml/cost_prediction/residential/data/construction_rates.csv

ml/material_estimation/data/material_intensity.xlsx
```

The project also maintains training datasets in the bidding and delay prediction data directories.

The `.gitignore` configuration excludes ML datasets from ordinary Git tracking. Model files and datasets must therefore be available at the expected paths when using a fresh clone. Required files should be obtained from the project's authorized dataset or artifact storage, or restored from a verified local development copy.

Do not replace trained model artifacts with newly trained models without checking compatibility with the existing inference services.

## 10. Running the Complete Application

The complete local application uses three primary services.

| Service | Default address |
|---|---|
| PostgreSQL | `localhost:5432` |
| FastAPI Backend | `http://127.0.0.1:8000` |
| Next.js Frontend | `http://localhost:3000` |

Start services in this order:

1. Start PostgreSQL.
2. Activate the backend environment and run FastAPI.
3. Open another terminal and run the Next.js frontend.
4. Open the frontend URL in a browser.
5. Sign in using an appropriate application account.

Use separate terminals for the backend and frontend servers.

## 11. Application Routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/register` | User registration |
| `/login` | User authentication |
| `/dashboard` | Role-specific project dashboard |
| `/dashboard/projects` | Project listing |
| `/dashboard/projects/new` | Create project |
| `/dashboard/projects/[id]` | Project details |
| `/dashboard/projects/[id]/edit` | Edit project |
| `/dashboard/projects/[id]/progress` | Project progress |
| `/dashboard/plans` | Building plan management |
| `/dashboard/milestones` | Milestone management |
| `/dashboard/workers` | Worker management |
| `/dashboard/materials` | Material management |
| `/dashboard/payments` | Payment management |
| `/dashboard/consultations` | Consultations and communication |
| `/dashboard/notifications` | Notifications |
| `/dashboard/portfolio` | Professional portfolios |
| `/dashboard/reports` | Project reports |
| `/dashboard/predictions` | Prediction and estimation modules |
| `/worker` | Worker dashboard |
| `/admin` | Administrator dashboard |

Access to application features depends on the authenticated user's role and project permissions.

## 12. REST API

The backend exposes REST endpoints under the following base path:

```text
/api/v1
```

### Main API Groups

```text
/api/v1/auth
/api/v1/users
/api/v1/projects
/api/v1/building-plans
/api/v1/milestones
/api/v1/site-updates
/api/v1/workers
/api/v1/attendance
/api/v1/wages
/api/v1/materials
/api/v1/material-usage
/api/v1/consultations
/api/v1/messages
/api/v1/notifications
/api/v1/portfolios
/api/v1/reviews
/api/v1/reports
/api/v1/admin
/api/v1/residential-predictions
/api/v1/delay-predictions
/api/v1/material-estimations
/api/v1/bidding-predictions
```

For actual available methods, request fields, response schemas and authorization requirements, refer to the generated FastAPI documentation:

```text
http://127.0.0.1:8000/docs
```

OpenAPI schema:

```text
http://127.0.0.1:8000/openapi.json
```

## 13. Database Management

ARCHIFY uses PostgreSQL for structured application data.

SQLAlchemy defines the application models, while Alembic manages changes to the database schema.

### Apply All Migrations

From the backend directory:

```bash
alembic upgrade head
```

### View Current Migration

```bash
alembic current
```

### View Migration History

```bash
alembic history
```

### Verify Database Connectivity

Ensure PostgreSQL is running and the database settings in `backend/.env` match the database server configuration.

Database migrations should be applied before starting the application on a new installation.

## 14. User Accounts and Administrative Access

Regular user accounts are created through the registration interface according to the application's registration rules.

The backend also includes the development administrator setup script:

```text
backend/scripts/create_dev_admin.py
```

Administrator account creation should follow the script's supported configuration and usage.

Administrator access is restricted to authorized accounts. Ordinary users must not be assigned administrator privileges through frontend-only changes.

The application provides distinct interfaces for regular project roles, workers and administrators.

## 15. File Storage

Building plan documents are stored under:

```text
backend/storage/plans/
```

This directory contains application-uploaded files and is excluded from Git tracking.

For backup, migration or deployment, preserve the database records and their corresponding uploaded documents together.

Do not place credentials, database exports or private uploaded documents in the public frontend assets directory.

## 16. Development Commands

### Frontend

Run the development server:

```bash
npm run dev
```

Run ESLint:

```bash
npm run lint
```

Run TypeScript checking:

```bash
npx tsc --noEmit
```

Create a production build:

```bash
npm run build
```

Run the production server after building:

```bash
npm run start
```

### Backend

Run the development server from the backend directory:

```bash
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check installed dependency compatibility:

```bash
python -m pip check
```

Apply database migrations:

```bash
python -m alembic upgrade head
```

### Git

Check the working tree:

```bash
git status
```

View recent commits:

```bash
git log --oneline -5
```

Stage intended source files:

```bash
git add <file-path>
```

Commit changes:

```bash
git commit -m "Describe changes"
```

Push changes:

```bash
git push origin main
```

Avoid staging virtual environments, credentials, generated files, private user uploads or large local datasets.

## 17. Configuration and Security

ARCHIFY separates application source code from local environment settings.

Environment configuration files include:

```text
backend/.env.example
frontend/.env.example
```

Local configuration files include:

```text
backend/.env
frontend/.env.local
```

The Git ignore configuration excludes local environment files and generated artifacts.

Security measures in the application include:

- Token-based authentication.
- Password hashing.
- Role-based authorization.
- Project access restrictions.
- Protected administrator endpoints.
- Controlled project-related operations.
- Server-side request validation.

Use secure credentials for PostgreSQL and application secrets. Do not reuse development secrets in production environments.

## 18. Troubleshooting

### Backend Cannot Connect to PostgreSQL

Check that PostgreSQL is running, the database exists and the values in `backend/.env` match the configured database account.

### Frontend Cannot Reach the Backend

Confirm that FastAPI is running on port `8000` and that `NEXT_PUBLIC_API_URL` points to:

```text
http://127.0.0.1:8000/api/v1
```

### Python Module Not Found

Activate the correct virtual environment and install the appropriate requirements file.

```bash
python -m pip install -r requirements.txt
```

### Database Tables Are Missing

Run the Alembic migrations from the backend directory:

```bash
alembic upgrade head
```

### Prediction Model Cannot Be Loaded

Confirm that the required model artifact exists at the expected location and that the installed scikit-learn, NumPy, Pandas and Joblib versions are compatible with the saved model.

### Material Estimation Cannot Read Excel Data

Confirm that `openpyxl` is installed and that the material intensity workbook exists at its configured path.

### Windows PowerShell Blocks Virtual Environment Activation

Use the virtual environment's Python executable directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Port Already in Use

Stop the existing process using the port, or adjust the application server configuration and corresponding frontend API URL.

## 19. Project Summary

ARCHIFY combines construction project administration, workforce coordination, material tracking, financial monitoring and project communication in a single application.

The system uses Next.js and React for the frontend, FastAPI for backend services, PostgreSQL for data storage and Python-based prediction modules for construction estimation and risk assessment.

Its modular architecture separates the user interface, business logic, persistence and estimation components, making the application suitable for local development, academic demonstration and further software development.

---

**Project:** ARCHIFY Construction Management System  
**Project Category:** MCA Academic Project  
**Application Type:** Full-Stack Web Application  
**Primary Domains:** Construction Management, Web Development, Database Management and Machine Learning
