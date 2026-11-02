import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, MapPinned, ShieldCheck, Zap } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { getToken, setToken } from '@/constants/api_management/MyHttpHelperWithToken';
import { SignInManager } from '@/modules/auth/authController';
import { parseApiError } from '@/utils/parseApiError';

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const { signIn, isLoading } = SignInManager();

  async function submit() {
    setError(null);

    try {
      const result = await signIn({ email: email.trim(), password });

      const isStaff = result.user.roles?.some((role) => role === 'ADMIN' || role === 'SUPPORT');
      if (!isStaff) {
        setError('That account cannot sign in to the admin dashboard.');
        return;
      }

      setToken(result.accessToken);
      navigate('/', { replace: true });
    } catch (e) {
      setError(parseApiError(e));
    }
  }

  if (getToken()) return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-full bg-white dark:bg-aiko-dark-950">
      <aside className="relative hidden w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#21B85A] via-aiko-green-600 to-aiko-green-950 p-12 text-white lg:flex">
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          viewBox="0 0 600 800"
          preserveAspectRatio="none"
          fill="none">
          <path
            d="M430 820 C 470 700, 610 640, 560 470 S 470 250, 620 120"
            stroke="white"
            strokeWidth="3"
            strokeDasharray="2 12"
            strokeLinecap="round"
          />
          
        </svg>
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-white/[0.06]" />

        <div className="relative flex items-center gap-3">
          <img src="/logo-mark.png" alt="" className="h-11 w-11 rounded-2xl shadow-lg shadow-black/20" />
          <span className="text-2xl font-extrabold tracking-tight">aiko</span>
        </div>

        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Run every delivery
            <br />
            <span className="text-aiko-lime-400">from one place.</span>
          </h2>
          <p className="mt-4 max-w-sm text-white/80">
            Watch riders live, approve new riders and keep orders moving across Minna.
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            <Feature icon={MapPinned} text="Live map of every rider on shift" />
            <Feature icon={ShieldCheck} text="KYC review and rider approvals" />
            <Feature icon={Zap} text="Real-time orders, payouts and support" />
          </ul>
        </div>

        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} Aiko · Staff access only</p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <img src="/logo-mark.png" alt="Aiko" className="mb-6 h-12 w-12 rounded-2xl shadow-lift lg:hidden" />
            <h1 className="text-2xl font-bold tracking-tight text-aiko-dark-900 dark:text-white">Welcome back</h1>
            <p className="mt-1 text-sm text-aiko-dark-500">Sign in to the Aiko admin console.</p>
          </div>

          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-aiko-dark-700 dark:text-aiko-dark-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aiko-dark-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  autoFocus
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@aiko.ng"
                  className="h-11 pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-aiko-dark-700 dark:text-aiko-dark-200">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aiko-dark-400" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="h-11 px-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-aiko-dark-400 hover:text-aiko-dark-700 dark:hover:text-aiko-dark-200">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-600 dark:bg-red-900/30 dark:text-red-300">
                {error}
              </p>
            ) : null}

            <Button type="submit" loading={isLoading} className="h-11 w-full">
              Sign in
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, text }: { icon: typeof MapPinned; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
        <Icon className="h-4 w-4 text-aiko-lime-400" />
      </span>
      <span className="text-white/90">{text}</span>
    </li>
  );
}
