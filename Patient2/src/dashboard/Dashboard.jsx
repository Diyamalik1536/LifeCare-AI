import { useMemo } from "react";
import Header from "../shared/Header";
import Sidebar from "../shared/Sidebar";
import Welcome from "./Welcome";
import StatCard from "./StatCard";
import HealthOverview from "./HealthOverview";
import QuickActions from "./QuickActions";
import RecentAppointments from "./RecentAppointments";
import { getAppointmentStats, formatDate, formatTime } from "../appointment/appointmentUtils";
import "./Dashboard.css";

function Dashboard({ appointments }) {
  // recalculated whenever appointments change (book / reschedule / cancel / doctor updates)
  const stats = useMemo(() => getAppointmentStats(appointments), [appointments]);

  const upcomingText = stats.nextAppointment
    ? `Next: ${formatDate(stats.nextAppointment.date)}, ${formatTime(stats.nextAppointment.time)}`
    : "No upcoming visits";

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Header title="Patient Dashboard" />
        <section className="dashboard">
          <div className="dashboard-welcome">
            <Welcome name="User" />
          </div>

          <div className="stats">
            <StatCard
              icon="📅"
              iconBg="rgba(6, 182, 212, 0.12)"
              title="Upcoming Appointments"
              value={stats.upcoming}
              text={upcomingText}
            />
            <StatCard
              icon="✅"
              iconBg="rgba(63, 166, 107, 0.14)"
              title="Completed Visits"
              value={stats.completed}
              text={`${stats.cancelled} cancelled`}
            />
            <StatCard
              icon="📋"
              iconBg="rgba(6, 182, 212, 0.12)"
              title="Health Records"
              value="5"
              text="Total records"
            />
            <StatCard
              icon="🩸"
              iconBg="rgba(6, 182, 212, 0.12)"
              title="Blood Requests"
              value="1"
              text="Active request"
            />
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-card">
              <HealthOverview />
            </div>
            <div className="dashboard-card">
              <QuickActions />
            </div>
          </div>

          <div className="dashboard-card recent-section">
            <RecentAppointments appointments={appointments} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;