# autocare1# Auto Care Intelligence

> **Full-Stack Automotive Health Monitoring & Workshop Service Management System**

Auto Care Intelligence is an enterprise-grade car health monitoring and service management system developed with a shared backend and two dedicated client platforms:
1. **Web Admin Dashboard** (`web-admin/`) — Built with React.js & Tailwind CSS for **Super Admin** and **Admin**.
2. **Android Mobile Application** (`mobile-app/`) — Built with React Native & Expo for **Vehicle Owners** and **Mechanics**.
3. **Shared Backend & Calculation Engine** (`backend/`) — Built with Node.js, Express.js, Prisma ORM, and MySQL.

---

## 🚀 Quick Start Guide (Run Directly in VS Code)

You can run every part of the application right inside **VS Code** using its built-in terminal (`Ctrl + ~`).

---

### Step 1: Running the Web Admin Dashboard (React.js)

1. Open a terminal in VS Code.
2. Navigate to `web-admin` and install packages (first time only):
   ```bash
   cd web-admin
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Hold `Ctrl` and click the link in terminal: `http://localhost:5173`
5. The portal will open in your browser with full Super Admin and Admin capabilities!

> **Quick Demo Accounts (Ready to test on Login Screen):**
> * **Super Admin**: `admin@autocare.com` (Has Admin Management, Audit Logs, Rules Configuration)
> * **Branch Admin**: `ahmedabad.admin@autocare.com` (Has Fleet, Owners, Mechanics, Inspections, Services)
> * *Click the "Super Admin" / "Admin" toggle in the top navbar at any time to switch views instantly during presentation!*

---

### Step 2: Running the Android Mobile App (React Native / Expo)

1. Open a **new terminal tab** in VS Code (click the `+` icon in terminal).
2. Navigate to `mobile-app` and install packages (first time only):
   ```bash
   cd mobile-app
   npm install
   ```
3. Start Expo:
   ```bash
   npx expo start --lan
   ```
4. **Choose how you want to preview the app:**
   * **On your Android Phone (Best for demo):** Install the free **Expo Go** app from Google Play Store and scan the QR code in the terminal.
   * **In your Web Browser:** Simply press **`w`** in the terminal to view the mobile screens in Chrome/Edge.
   * **In Android Emulator:** Press **`a`** in the terminal (if Android Studio is installed).

For Android Expo Go, start the backend on port 5000 and connect the phone and computer to the same Wi-Fi. Open the Expo LAN QR code. Leave `EXPO_PUBLIC_API_URL` unset for automatic detection. You can verify access by opening `http://<computer-ip>:5000/health` on the phone.

After the first successful connection, the app can find the same backend on a new IP in the same /24 address range when a connection check or API call runs. If the app reloads after the computer's IP has already changed, or the computer moves to a different address range, restart Expo and scan its current LAN QR code.

> **Unified Mobile Login (Auto-Detects Role):**
> * **Owner (2 Cars in Garage):** Phone `9876543210` • Password `OwnerPass@123`
>   * *Features: Multi-car picker, overall health gauge, inspection coverage %, 8 component breakdown, active safety alerts banner, maintenance recommendations, trends chart, service history, notifications.*
> * **Mechanic:** ID `MECH-AHM-001` • Password `MechPass@123`
>   * *Features: Physical inspection wizard (enter actual mm, PSI, Volts, oil condition), vehicle search by reg number, quick car registration, service logger.*
> * **First-Time Password Change:** Phone `9811223344` • Password `TempPass@123`
>   * *Features: Enforces setting permanent password before accessing garage.*

---

### Step 3: Running the Core Calculation Engine Unit Tests

From the workspace root or `backend` folder:
```bash
node --test backend/src/tests/healthEngine.test.js
```
* **Tests include:**
  1. *Uninspected component returns `score: null` and is NEVER treated as 100% healthy.*
  2. *Deterministic brake health calculation from pad mm thickness and disc condition.*
  3. *Partial inspection coverage calculation ($H = \frac{\sum w_i \cdot s_i}{\sum w_i}$).*
  4. *Autonomous critical safety hazards triggered independently of overall health score.*

---

## 🏛️ System Architecture

```text
auto-care-intelligence/
├── backend/                  # Shared Node.js + Express + Prisma + MySQL API & Engines
│   ├── prisma/               # Schema, migrations, seed script
│   ├── src/
│   │   ├── engines/          # Deterministic Health, Safety, and Recommendation Engines
│   │   └── tests/            # Automated test suite
├── web-admin/                # React.js (Vite) + Tailwind CSS Dashboard (Super Admin & Admin)
│   └── src/
│       ├── components/       # Nav, Sidebar, StatCards, HealthGauge, Modals
│       ├── context/          # Auth & Role switching
│       └── pages/            # Fleet, Owners, Mechanics, Inspections, Hazards, Logs, Rules
├── mobile-app/               # React Native (Expo) Android App (Owners & Mechanics)
│   ├── App.js                # Dynamic navigation based on user role
│   └── src/
│       ├── screens/owner/    # Health meter, component cards, safety alerts, trends, tips
│       └── screens/mechanic/ # Physical inspection wizard, car search, register vehicle
└── docker-compose.yml        # Optional instant MySQL container
```

---

## 🛡️ Core Rules & Design Principles

1. **No Arbitrary Percentages:** Mechanics physically measure parameters (e.g. pad mm, tire tread mm, voltage V, oil sludge). The backend scoring engine calculates health deterministically.
2. **Uninspected $\neq$ Healthy:** If a component wasn't inspected, it is displayed as *"Not Inspected"* (never 100%).
3. **Autonomous Safety Overrides:** Critical hazards (e.g. brake pads &lt; 2.0mm or tire bulges) raise prominent red alerts regardless of how high the vehicle's overall health percentage is.
4. **Permanent Audit Trail:** Historical inspection calculations and rule versions are permanently immutable.
