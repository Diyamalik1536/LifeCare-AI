import { NavLink } from 'react-router-dom'
import { MdOutlineCalendarToday, MdOutlineQueue } from 'react-icons/md'
import { FaRegUser } from 'react-icons/fa'
import { AiOutlinePlus } from 'react-icons/ai'
import { BsFileEarmarkText } from 'react-icons/bs'
import '../styles/sidebar.css'

function Sidebar() {
  const ROLE_URL = import.meta.env.PROD
    ? '/'
    : 'http://localhost:5173/'

  return (
    <div className="sidebar">

      {/* Clickable Logo and app name */}
      <a
        href={ROLE_URL}
        className="sidebar-logo"
        style={{ textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}
        title="Back to Role Selection"
      >
        <img
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt="LifeCare-AI Logo"
          className="sidebar-logo-img"
        />
        <h1 className="sidebar-title">
          LifeCare<span className="sidebar-title-accent">-Ai</span>
        </h1>
      </a>

      <p className="sidebar-section-label">DOCTOR PORTAL</p>

      <nav className="sidebar-nav">

        <NavLink
          to="/"
          end
          className={({ isActive }) => "sidebar-link" + (isActive ? " sidebar-link-active" : "")}
        >
          <MdOutlineCalendarToday className="sidebar-icon" />
          <span>Schedule</span>
        </NavLink>

        <NavLink
          to="/smart-queue"
          className={({ isActive }) => "sidebar-link" + (isActive ? " sidebar-link-active" : "")}
        >
          <MdOutlineQueue className="sidebar-icon" />
          <span>Smart Queue</span>
        </NavLink>

        <NavLink
          to="/patients"
          className={({ isActive }) => "sidebar-link" + (isActive ? " sidebar-link-active" : "")}
        >
          <FaRegUser className="sidebar-icon" />
          <span>Patients</span>
        </NavLink>

        <NavLink
          to="/consultations"
          className={({ isActive }) => "sidebar-link" + (isActive ? " sidebar-link-active" : "")}
        >
          <AiOutlinePlus className="sidebar-icon" />
          <span>Consultations</span>
        </NavLink>

        <NavLink
          to="/prescriptions"
          className={({ isActive }) => "sidebar-link" + (isActive ? " sidebar-link-active" : "")}
        >
          <BsFileEarmarkText className="sidebar-icon" />
          <span>Prescriptions</span>
        </NavLink>

      </nav>
    </div>
  )
}

export default Sidebar