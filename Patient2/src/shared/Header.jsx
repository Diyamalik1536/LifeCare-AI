
import { useState } from "react";
import "./Header.css";

function Header({ title = "Patient Dashboard", search, setSearch }) {
  const [localSearch, setLocalSearch] = useState("");

  const searchValue = search ?? localSearch;

  const handleSearch = (value) => {
    if (setSearch) {
      setSearch(value);
    } else {
      setLocalSearch(value);
    }
  };

  return (
    <header className="app-header">
      <h1>{title}</h1>

      <div className="app-header-search">
        <span className="search-icon">🔍</span>
        <input
          type="search"
          placeholder="Search doctors, appointments..."
          value={searchValue}
          onChange={(e) => handleSearch(e.target.value)}
          aria-label="Search"
        />
      </div>

      <div className="app-header-profile">
        <div className="profile-avatar">👤</div>
        <div className="profile-details">
          <p className="profile-name">User</p>
          <p className="profile-role">Patient</p>
        </div>
      </div>
    </header>
  );
}

export default Header;
