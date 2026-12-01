import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { DevPulseLogo } from '../components/common/DevPulseLogo';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#090a0f] text-zinc-100 p-6 text-center">
      <div className="mb-6">
        <DevPulseLogo size="xl" variant="badge" animated />
      </div>
      <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2 font-mono">404</h1>
      <h2 className="text-lg font-semibold text-zinc-200 mb-2">Page Not Found</h2>
      <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
        The route you are looking for does not exist or may have been moved.
      </p>
      <Link to="/dashboard">
        <Button size="sm" leftIcon={<ArrowLeft className="w-4 h-4 mr-1" />}>
          Return to Dashboard
        </Button>
      </Link>
    </div>
  );
}

export default NotFoundPage;
