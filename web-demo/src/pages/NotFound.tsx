import { ArrowLeft, Compass, MonitorPlay } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/Brand';

export default function NotFound() {
  return (
    <div className="page page-404">
      <div className="page-404-card">
        <BrandMark size={54} />
        <span className="eyebrow">
          <Compass size={13} aria-hidden="true" /> Error 404
        </span>
        <h1>
          This page drifted off <span className="hero-gradient">into the dusk.</span>
        </h1>
        <p>
          The address you followed does not exist in this demo. It may have been a typo, or a feature that is still
          only planned.
        </p>
        <div className="page-404-actions">
          <Link to="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
          <Link to="/demo" className="btn btn-ghost">
            <MonitorPlay size={16} aria-hidden="true" /> Open the demo
          </Link>
        </div>
        <p className="page-404-note">Astra OS is at {`Phase 1A · Infrastructure alpha`} — no bootable ISO exists yet.</p>
      </div>
    </div>
  );
}
