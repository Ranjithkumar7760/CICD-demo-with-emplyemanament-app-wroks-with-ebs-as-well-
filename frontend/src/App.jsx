import { NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { LayoutDashboard, UsersRound, UserPlus, Settings, Bell, Search, ChevronRight } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import EmployeeForm from './pages/EmployeeForm';
import EmployeeDetails from './pages/EmployeeDetails';
import AuthPage from './pages/AuthPage';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

const navItems = [{ to: '/', label: 'Overview', icon: LayoutDashboard }, { to: '/employees', label: 'Employees', icon: UsersRound }, { to: '/employees/new', label: 'Add employee', icon: UserPlus }];

function Shell() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const current = location.pathname.includes('/employees') ? (location.pathname.includes('new') ? 'Add employee' : 'Employees') : 'Overview';
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">P</span><span>peopleboard</span></div>
      <div className="workspace"><span className="workspace-dot" /> Northstar Studio <span className="workspace-chevron">⌄</span></div>
      <p className="nav-label">Workspace</p>
      <nav>{navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'} end={to === '/'}><Icon size={18} strokeWidth={1.8} />{label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><NavLink to="/" className="nav-item"><Settings size={18} />Settings</NavLink><button className="logout-link" onClick={logout}>Sign out</button><div className="profile-mini"><div className="avatar avatar-teal">{user?.name?.slice(0, 2).toUpperCase() || 'AM'}</div><div><strong>{user?.name || 'Administrator'}</strong><small>{user?.email || 'Administrator'}</small></div><span>•••</span></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{current}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Search"><Search size={18} /></button><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><div className="avatar avatar-orange">AM</div></div></header>
      <div className="page-content"><Outlet /></div>
    </main>
  </div>;
}
export default function App() { return <Routes><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/signup" element={<AuthPage mode="signup" />} /><Route element={<ProtectedRoute />}><Route element={<Shell />}><Route path="/" element={<Dashboard />} /><Route path="/employees" element={<Employees />} /><Route path="/employees/new" element={<EmployeeForm />} /><Route path="/employees/:id/edit" element={<EmployeeForm />} /><Route path="/employees/:id" element={<EmployeeDetails />} /></Route></Route></Routes>; }
