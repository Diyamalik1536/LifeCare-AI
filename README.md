LifeCare AI
LifeCare AI is a frontend-based healthcare management application that connects patients, doctors and blood donors through dedicated portals. It focuses on appointment scheduling, smart patient queues, prescription assistance and blood donation management.

Live demo: LifeCare AI

Repository: Diyamalik1536/LifeCare-AI
Features
Patient portal
- Dashboard with appointment summaries.
- Book, reschedule and cancel appointments.
- Track appointment status, queue tokens and patients ahead.
- Health records, messages and donor registration interfaces.
- Validation for past dates and conflicting appointment slots.
Doctor portal
- Manage appointment requests and schedules.
- Accept or reject appointment requests.
- Start and complete consultations using the smart queue.
- Patient management and prescription interfaces.
- Search standardized medicine names using the RxNorm API.
Blood donor portal
- Blood donation dashboard and donor registration management.
- Blood inventory and emergency request interfaces.
- Donor matching using rule-based compatibility and eligibility scoring.
- Shared donor request status updates.
Role selection portal
- Central entry point for Patient, Doctor and Blood Donor portals.
- Hosts the shared storage bridge used for inter-portal communication.
Technology Stack
Technology	Purpose
React	Component-based user interfaces
JavaScript (ES6+)	Application logic
HTML and CSS	Layout and styling
Redux Toolkit and React Redux	Application state management
React Context API	Shared UI functionality, including toast notifications
React Router	Client-side navigation
LocalStorage API	Browser-based data persistence
postMessage API and iframe	Communication between portals
RxNorm REST API	Medicine search
Vite	Development server and production builds
Jest and React Testing Library	Donor module testing
Git, GitHub and Vercel	Version control and deployment
System Architecture
The repository contains four independent React applications. They run on separate ports during development and are combined into one deployment under a common domain in production.
```mermaid
flowchart TD
    R[Role selection portal] --> P[Patient portal]
    R --> D[Doctor portal]
    R --> B[Blood donor portal]
    P <-->|postMessage| S[Shared iframe bridge]
    D <-->|postMessage| S
    B <-->|postMessage| S
    S <--> L[(Browser LocalStorage)]
    D -->|HTTP GET| A[RxNorm REST API]
```
State management and synchronization
Each functional portal maintains its own Redux store. Shared appointment and donor data are synchronized through a hidden iframe that loads Role/public/bridge.html. The browser's postMessage API transfers data between the portal and the bridge. The bridge persists data in LocalStorage and communicates storage updates to connected portals.

Shared storage keys:
- lifecare_appointments
- lifecare_donor_requests
- lifecare_shared_queue_v1
Message origin and source checks restrict bridge communication. Queue records are merged by appointment ID, with the most recent updatedAt value taking precedence.
Smart Queue Management
The appointment queue follows First In, First Out (FIFO) ordering for each doctor and appointment date.
1. A patient books an appointment with an available time slot.
2. The application finds the highest existing non-cancelled token for that doctor and date and assigns the next token (maxToken + 1).
3. The appointment enters the queue with appointment status Pending and queue status Waiting.
4. Active queue entries are filtered by doctor and date and sorted by token number.
5. The doctor can start the next waiting consultation and mark it completed.
6. Queue information is synchronized with the patient portal, including token, position, patients ahead and current consultation.
7. Rescheduling assigns a new token for the selected date and returns the request to the waiting queue.
The queue uses JavaScript arrays, filtering, sorting and Redux reducers rather than a separate queue server. React's useMemo is used for derived queue and appointment lists.
External API Integration
The Doctor portal integrates the RxNorm REST API from the U.S. National Library of Medicine for medicine search in the prescription interface.

Endpoint:
GET https://rxnav.nlm.nih.gov/REST/drugs.json?name=<medicine-name>
Implementation: Doctor/src/services/medicineApi.js

The service uses fetch, async/await, URL encoding, JSON parsing and HTTP error handling. Results are mapped to medicine names and RxNorm concept identifiers (RxCUI). The prescription interface uses debounced search to reduce unnecessary requests.
Project Structure
LifeCare-AI/
├── Role/                  # Role selection and shared storage bridge
│   ├── public/bridge.html
│   └── src/
├── Patient2/              # Patient portal
│   └── src/
│       ├── appointment/
│       ├── queue/
│       ├── shared/
│       └── store/
├── Doctor/                # Doctor portal
│   └── src/
│       ├── pages/
│       ├── queue/
│       ├── services/
│       └── store/
├── Donor/                 # Blood donation portal
│   └── src/
│       ├── components/
│       ├── pages/
│       └── store/
├── build-all.mjs          # Combined production build
├── vercel.json            # Deployment and routing configuration
└── README.md
Getting Started
Prerequisites
- Node.js 22.12+ (a current supported LTS release is recommended)
- npm
- Git
Clone the repository:
git clone https://github.com/Diyamalik1536/LifeCare-AI.git
cd LifeCare-AI
Open four separate terminals from the repository root and run one block in each terminal.

Terminal 1 — Role portal
cd Role
npm ci
npm run dev
Terminal 2 — Patient portal
cd Patient2
npm ci
npm run dev
Terminal 3 — Doctor portal
cd Doctor
npm ci
npm run dev
Terminal 4 — Donor portal
cd Donor
npm ci
npm run dev
Portal	Local URL	Production path
Role	http://localhost:5173	/
Patient	http://localhost:5174	/patient/
Doctor	http://localhost:5175	/doctor/
Donor	http://localhost:5176	/donor/
Start the Role portal before testing synchronization because it hosts the shared storage bridge. Open all portals in the same browser profile.
Production Build and Deployment
Build all applications from the repository root:
node build-all.mjs
The script installs dependencies, builds each application and copies the generated files into a common output directory:
dist/
├── index.html
├── bridge.html
├── patient/
├── doctor/
└── donor/
The project is deployed on Vercel using a single combined deployment.
Vercel setting	Value
Framework preset	Other
Build command	node build-all.mjs
Output directory	dist
Production branch	main
The root vercel.json defines the build command, output directory and routing fallbacks for each portal. A common production origin simplifies browser storage sharing.
Testing
The Donor module includes Jest unit and integration tests for donor requests and Redux state logic. To run them:
cd Donor
npm ci
npm test
Suggested manual integration checks:
- Book an appointment and verify it appears in the Doctor portal.
- Verify token order and queue position for multiple patients.
- Start and complete a consultation and check the Patient portal updates.
- Register a donor request and verify status synchronization.
- Search for a medicine in the prescription interface.
- Refresh portals and check browser data persistence.
- Verify navigation and direct URL access in the production deployment.
Current Limitations
LifeCare AI is an academic frontend prototype. It does not have a dedicated backend, production authentication or a connected database. Shared data is browser-local and does not synchronize across devices or independent browser profiles. Some modules use demonstration data. RxNorm provides medicine terminology, not clinical prescribing advice. Donor matching is rule-based, not a trained AI model.

Do not enter real patient records or sensitive medical information into this demonstration application.
Future Enhancements
- Backend REST APIs and database integration.
- Secure authentication and role-based authorization.
- Server-managed queues and cross-device synchronization.
- Improved conflict handling, automated testing and accessibility.
- Secure medical record management and notification services.
Team
Developed as an academic project by Computer Science and Engineering students at Chitkara University.
- Diya Malik — Team Lead, Smart Queue Management, Integration and Deployment
- Dhani
- Pranjal
- Gitanshi
Acknowledgements
- React and Redux Toolkit communities
- U.S. National Library of Medicine — RxNorm API
- Vercel and GitHub
