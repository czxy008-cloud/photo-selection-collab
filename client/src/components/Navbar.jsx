import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        📷 照片选片平台
      </Link>
      <ul className="navbar-nav">
        <li>
          <NavLink to="/" end>
            首页
          </NavLink>
        </li>
        {user ? (
          <>
            <li>
              <NavLink to="/dashboard">
                控制台
              </NavLink>
            </li>
            <li>
              <NavLink to="/albums">
                相册管理
              </NavLink>
            </li>
            <li>
              <NavLink to="/albums/create">
                创建相册
              </NavLink>
            </li>
            <li>
              <button onClick={handleLogout}>
                退出 ({user.name})
              </button>
            </li>
          </>
        ) : (
          <li>
            <NavLink to="/login">
              登录
            </NavLink>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default Navbar;
