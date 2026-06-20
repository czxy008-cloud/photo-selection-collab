import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { albumAPI } from '../services/api.js';

function Dashboard() {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlbums();
  }, []);

  const loadAlbums = async () => {
    try {
      const response = await albumAPI.getAll();
      setAlbums(response.data);
    } catch (error) {
      console.error('Failed to load albums:', error);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    totalAlbums: albums.length,
    totalPhotos: albums.reduce((sum, a) => sum + (a.photoCount || 0), 0),
    activeAlbums: albums.filter((a) => a.status === 'active').length,
    completedAlbums: albums.filter((a) => a.status === 'completed').length,
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  const isExpired = (expiryDate) => {
    return expiryDate && new Date() > new Date(expiryDate);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>加载中...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>控制台</h1>
        <Link to="/albums/create" className="btn btn-primary">
          + 创建相册
        </Link>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '32px' }}>
        <div className="stats-card">
          <div className="stats-value">{stats.totalAlbums}</div>
          <div className="stats-label">相册总数</div>
        </div>
        <div className="stats-card">
          <div className="stats-value">{stats.totalPhotos}</div>
          <div className="stats-label">照片总数</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#10b981' }}>
            {stats.activeAlbums}
          </div>
          <div className="stats-label">进行中</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#3b82f6' }}>
            {stats.completedAlbums}
          </div>
          <div className="stats-label">已完成</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">最近相册</h2>
          <Link to="/albums" className="btn btn-sm btn-secondary">
            查看全部
          </Link>
        </div>

        {albums.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#808080' }}>
            <p>暂无相册，</p>
            <Link to="/albums/create" style={{ color: '#3b82f6' }}>
              创建第一个相册
            </Link>
          </div>
        ) : (
          <div className="grid grid-3">
            {albums.slice(0, 6).map((album) => (
              <Link
                key={album._id}
                to={`/albums/${album._id}`}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="album-card">
                  <div className="album-card-header">
                    <div>
                      <div className="album-title">{album.title}</div>
                      <div className="album-client">客户：{album.clientName}</div>
                    </div>
                    <span
                      className={`album-status status-${
                        isExpired(album.expiryDate) ? 'expired' : album.status
                      }`}
                    >
                      {isExpired(album.expiryDate) ? '已过期' : album.status === 'active' ? '进行中' : '已完成'}
                    </span>
                  </div>
                  <div className="album-meta">
                    <span>📷 {album.photoCount || 0} 张</span>
                    <span>📅 {formatDate(album.createdAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
