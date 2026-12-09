import { useAuth } from '../../context/AuthContext';
import { isApiConfigured } from '../../services/api';

export default function SystemBanner() {
  const { systemBanner, backendOnline } = useAuth();
  let label = systemBanner;
  if (!isApiConfigured) {
    label = `${systemBanner} | Backend API URL not configured (set VITE_API_URL)`;
  } else if (!backendOnline) {
    label = `${systemBanner} | Backend API unreachable (start backend server or verify VITE_API_URL)`;
  }
  return (
    <div className="w-full bg-ink text-white text-xs font-medium py-1.5 px-4 text-center tracking-wide">
      {label}
    </div>
  );
}
