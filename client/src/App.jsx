import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AlbumList from './pages/AlbumList.jsx';
import AlbumDetail from './pages/AlbumDetail.jsx';
import AlbumViewer from './pages/AlbumViewer.jsx';
import EditingSummary from './pages/EditingSummary.jsx';
import CreateAlbum from './pages/CreateAlbum.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/album/:accessCode" element={<AlbumViewer />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/albums"
            element={
              <ProtectedRoute>
                <AlbumList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/albums/create"
            element={
              <ProtectedRoute>
                <CreateAlbum />
              </ProtectedRoute>
            }
          />
          <Route
            path="/albums/:id"
            element={
              <ProtectedRoute>
                <AlbumDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/albums/:id/editing-summary"
            element={
              <ProtectedRoute>
                <EditingSummary />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
