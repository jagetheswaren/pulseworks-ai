import { useAuth } from '../../context/AuthContext';

export default function SystemBanner() {
  const { systemBanner, backendOnline } = useAuth();
  return (
    <div className="w-full bg-ink text-white text-xs font-medium py-1.5 px-4 text-center tracking-wide">
      {backendOnline
        ? systemBanner
        : `${systemBanner} | Backend API unreachable (set VITE_API_URL or start local backend on port 5000)`}
    </div>
  );
}
