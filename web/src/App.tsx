import { Outlet } from 'react-router-dom';
import Header from './components/Header';
import InstallPrompt from './components/InstallPrompt';

export default function App() {
  return (
    <div className="min-h-full flex flex-col">
      <Header />
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 py-4 sm:py-6">
        <Outlet />
      </main>
      <InstallPrompt />
      <footer className="text-center text-xs text-slate-400 py-6">
        UEW plan · dane z plan.ue.wroc.pl · niezależna aplikacja studencka
      </footer>
    </div>
  );
}
