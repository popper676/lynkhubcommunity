import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './views/HomeView';
import { RegisterView } from './views/RegisterView';
import { LoginView } from './views/LoginView';
import { ProfileView } from './views/ProfileView';
import { SettingsView } from './views/SettingsView';
import { SearchView } from './views/SearchView';
import { DashboardView } from './views/DashboardView';
import { CommunitiesView } from './views/CommunitiesView';
import { CommunityDetailView } from './views/CommunityDetailView';
import { CommunityDashboardView } from './views/CommunityDashboardView';
import { CoursesView } from './views/CoursesView';
import { CourseDetailView } from './views/CourseDetailView';
import { CourseEditView } from './views/CourseEditView';
import { JobsView } from './views/JobsView';
import { MarketplaceView } from './views/MarketplaceView';
import { ChallengesView } from './views/ChallengesView';
import { RoleProtectedRoute } from './components/RoleProtectedRoute';

function ScrollReveal() {
  const location = useLocation();
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('active')),
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    const timer = setTimeout(() => {
      document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
    }, 50);
    return () => { clearTimeout(timer); obs.disconnect(); };
  }, [location.pathname]);
  return null;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollReveal />
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<HomeView />} />
              <Route path="/register" element={<RegisterView />} />
              <Route path="/login" element={<LoginView />} />
              <Route path="/profile" element={<ProfileView />} />
              <Route path="/settings" element={<SettingsView />} />
              <Route path="/search" element={<SearchView />} />
              <Route path="/dashboard" element={<RoleProtectedRoute fallback="/settings"><DashboardView /></RoleProtectedRoute>} />
              <Route path="/communities" element={<CommunitiesView />} />
              <Route path="/community/:slug" element={<CommunityDetailView />} />
              <Route path="/community/:slug/dashboard" element={<CommunityDashboardView />} />
              <Route path="/courses" element={<CoursesView />} />
              <Route path="/courses/:id" element={<CourseDetailView />} />
              <Route path="/courses/:id/edit" element={<RoleProtectedRoute><CourseEditView /></RoleProtectedRoute>} />
              <Route path="/jobs" element={<JobsView />} />
              <Route path="/marketplace" element={<MarketplaceView />} />
              <Route path="/challenges" element={<ChallengesView />} />
              <Route path="/about" element={<div className="container" style={{ padding: '4rem 1rem' }}><h1>About Lynk Hub</h1><p>Community platform for Myanmar youth.</p></div>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
