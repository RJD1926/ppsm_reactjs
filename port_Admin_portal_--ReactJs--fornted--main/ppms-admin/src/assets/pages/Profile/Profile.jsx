import { useState } from "react";
import "./Profile.scss";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaLock,
  FaBell,
  FaMoon,
  FaSun,
} from "react-icons/fa";

const Profile = () => {
  const [darkMode, setDarkMode] = useState(false);

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-theme");
  };

  return (
    <div className="profile">
      {/* PROFILE CARD */}
      <div className="profile__card">
        <div className="profile__avatar">
          <img
            src="https://i.pravatar.cc/150?img=12"
            alt="Admin Avatar"
          />
        </div>

        <h2>Mahesh Kumar</h2>
        <p>Port Administrator</p>

        <button className="btn primary">Edit Profile</button>
      </div>

      {/* PERSONAL INFO */}
      <div className="profile__section">
        <h3>Personal Information</h3>

        <div className="info-grid">
          <div className="info-item">
            <FaUser />
            <span>Mahesh Kumar</span>
          </div>

          <div className="info-item">
            <FaEnvelope />
            <span>admin@ppms.com</span>
          </div>

          <div className="info-item">
            <FaPhone />
            <span>+91 9876543210</span>
          </div>
        </div>
      </div>

      {/* CHANGE PASSWORD */}
      <div className="profile__section">
        <h3>Change Password</h3>

        <div className="form-group">
          <FaLock />
          <input type="password" placeholder="Current Password" />
        </div>

        <div className="form-group">
          <FaLock />
          <input type="password" placeholder="New Password" />
        </div>

        <div className="form-group">
          <FaLock />
          <input type="password" placeholder="Confirm Password" />
        </div>

        <button className="btn primary">Update Password</button>
      </div>

      {/* THEME SETTINGS */}
      <div className="profile__section">
        <h3>Theme Settings</h3>

        <div className="theme-toggle" onClick={toggleTheme}>
          {darkMode ? <FaMoon /> : <FaSun />}
          <span>{darkMode ? "Dark Mode" : "Light Mode"}</span>
        </div>
      </div>

      {/* NOTIFICATION SETTINGS */}
      <div className="profile__section">
        <h3>Notification Settings</h3>

        <div className="notification-item">
          <FaBell />
          <span>Email Notifications</span>
          <input type="checkbox" defaultChecked />
        </div>

        <div className="notification-item">
          <FaBell />
          <span>SMS Alerts</span>
          <input type="checkbox" />
        </div>

        <div className="notification-item">
          <FaBell />
          <span>Push Notifications</span>
          <input type="checkbox" defaultChecked />
        </div>
      </div>

      {/* ACTIVITY TIMELINE */}
      <div className="profile__section">
        <h3>Activity Timeline</h3>

        <ul className="timeline">
          <li>
            <span>✔</span> Approved visitor request (12 Aug 2026)
          </li>
          <li>
            <span>✔</span> Updated profile settings (10 Aug 2026)
          </li>
          <li>
            <span>✔</span> Logged into system (09 Aug 2026)
          </li>
          <li>
            <span>✔</span> Rejected visitor request (08 Aug 2026)
          </li>
        </ul>   
    </div>
    </div>
    );
};

export default Profile;
