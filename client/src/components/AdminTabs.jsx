import { NavLink } from 'react-router-dom';

const links = [
  { to: '/admin-overview', label: 'Overview' },
  { to: '/admin-dashboard', label: 'Providers' },
  { to: '/admin-requests', label: 'Requests' },
  { to: '/admin-reports', label: 'Reports' },
  { to: '/admin-categories', label: 'Categories' }
];

function AdminTabs() {
  return (
    <nav className="admin-tabs" aria-label="Admin">
      {links.map((link) => (
        <NavLink key={link.to} to={link.to}>
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default AdminTabs;
