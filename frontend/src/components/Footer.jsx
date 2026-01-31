import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <div className="logo-icon">LH</div>
              <span>Lynk Hub</span>
            </div>
            <p className="footer-tagline">Connect, Create, Change.<br />The future is yours.</p>
          </div>
          <div className="footer-links">
            <h4>Platform</h4>
            <Link to="/communities">Communities</Link>
            <Link to="/courses">Courses</Link>
            <Link to="/jobs">Jobs</Link>
          </div>
          <div className="footer-links">
            <h4>Company</h4>
            <Link to="/about">About Us</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 Lynk Hub. All rights reserved.</p>
          <p>Made with 💜 for Myanmar Youth</p>
        </div>
      </div>
    </footer>
  );
}
