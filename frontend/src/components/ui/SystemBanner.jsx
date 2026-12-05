import { useAuth } from '../../context/AuthContext';

export default function SystemBanner() {
  const { systemBanner } = useAuth();
  return (
    <div className="w-full bg-ink text-white text-xs font-medium py-1.5 px-4 text-center tracking-wide">
      {systemBanner}
    </div>
  );
}
