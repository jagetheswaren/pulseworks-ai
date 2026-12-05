import { Outlet } from 'react-router-dom';
import SystemBanner from '../components/ui/SystemBanner';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-sand flex flex-col">
      <SystemBanner />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-sheet border border-line p-6 sm:p-8">
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-ink text-white flex items-center justify-center font-bold text-sm">
              PW
            </div>
            <span className="text-xl font-bold text-ink tracking-tight">PulseWorks AI</span>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
