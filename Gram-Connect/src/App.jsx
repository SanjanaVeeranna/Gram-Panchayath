import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ROLES } from './utils/constants.js';
import Home from './pages/Home.jsx';
import Access from './pages/Access.jsx';
import Categories from './pages/Categories.jsx';
import ComplaintForm from './pages/ComplaintForm.jsx';
import Registered from './pages/Registered.jsx';
import Status from './pages/Status.jsx';
import MemberLogin from './pages/MemberLogin.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ShgLogin from './pages/ShgLogin.jsx';
import Groups from './pages/Groups.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="access" element={<Access />} />
        <Route path="report" element={<Categories />} />
        <Route path="report/:categoryKey" element={<ComplaintForm />} />
        <Route path="registered/:id" element={<Registered />} />
        <Route path="status" element={<Status />} />
        <Route path="member/login" element={<MemberLogin />} />
        <Route path="member/dashboard" element={
          <ProtectedRoute roles={[ROLES.MEMBER]} redirectTo="/member/login"><Dashboard /></ProtectedRoute>
        } />
        <Route path="shg/login" element={<ShgLogin />} />
        <Route path="shg/groups" element={
          <ProtectedRoute roles={[ROLES.SHG, ROLES.MEMBER]} redirectTo="/shg/login"><Groups /></ProtectedRoute>
        } />
        <Route path="home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
