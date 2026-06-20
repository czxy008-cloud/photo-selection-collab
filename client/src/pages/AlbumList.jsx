import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { albumAPI } from '../services/api.js';

function AlbumList() {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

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

  const handleDelete = async (id, e) => {
    e.preventDefault();
    if (window.confirm('确定要删除这个相册吗？所有照片和评论也将被删除。')) {
      try {
        await albumAPI.delete(id);
        setAlbums(albums.filter((a) => a._id !== id));
      } catch (error) {
        console.error('Failed to delete album:', error);
      }
    }
  };

  const copyLink = (accessUrl, e) => {
    e.preventDefault();
    navigator.clipboard.writeText(accessUrl);
    alert('链接已复制到剪贴板');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  const isExpired = (expiryDate) => {
    return expiryDate && new Date() > new Date(expiryDate);
  };

  const filteredAlbums = albums.filter((album) => {
    if (filter === 'all') return true;
    if (filter === 'active') return album.status === 'active' && !isExpired(album.expiryDate);
    if (filter === 'expired') return isExpired(album.expiryDate);
    if (filter === 'completed') return album.status === 'completed';
    return true;
  });

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>加载中...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>相册管理</h1>
        <Link to="/albums/create" className="btn btn-primary">
          + 创建相册
        </Link>
      </div>

      <div className="filter-bar">
        <span style={{ color: '#808080', fontSize: '0.9rem' }}>筛选：</span>
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          全部 ({albums.length})
        </button>
        <button
          className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
          onClick={() => setFilter('active')}
        >
          进行中 ({albums.filter((a) => a.status === 'active' && !isExpired(a.expiryDate)).length})
        </button>
        <button
          className={`filter-btn ${filter === 'expired' ? 'active' : ''}`}
          onClick={() => setFilter('expired')}
        >
          已过期 ({albums.filter((a) => isExpired(a.expiryDate)).length})
        </button>
        <button
          className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          已完成 ({albums.filter((a) => a.status === 'completed').length})
        </button>
      </div>

      {filteredAlbums.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: '#808080' }}>暂无符合条件的相册</p>
        </div>
      ) : (
        <div className="grid grid-3">
          {filteredAlbums.map((album) => {
            const expired = isExpired(album.expiryDate);
            const accessUrl = `${window.location.origin}/album/${album.accessCode}`;

            return (
              <div key={album._id} className="album-card">
                <div className="album-card-header">
                  <div>
                    <Link
                      to={`/albums/${album._id}`}
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <div className="album-title">{album.title}</div>
                    </Link>
                    <div className="album-client">客户：{album.clientName}</div>
                  </div>
                  <span
                    className={`album-status status-${expired ? 'expired' : album.status}`}
                  >
                    {expired ? '已过期' : album.status === 'active' ? '进行中' : '已完成'}
                  </span>
                </div>

                {album.description && (
                  <p style={{ color: '#a0a0a0', fontSize: '0.9rem', marginBottom: '12px' }}>
                    {album.description}
                  </p>
                )}

                <div className="album-meta">
                  <span>📷 {album.photoCount || 0} 张</span>
                  <span>📅 {formatDate(album.createdAt)}</span>
                </div>

                {album.expiryDate && (
                  <div style={{ marginTop: '8px', fontSize: '0.85rem', color: expired ? '#ef4444' : '#808080' }}>
                    ⏰ 有效期至：{formatDate(album.expiryDate)}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <Link
                    to={`/albums/${album._id}`}
                    className="btn btn-sm btn-primary"
                    style={{ flex: 1 }}
                  >
                    查看
                  </Link>
                  <Link
                    to={`/albums/${album._id}/editing-summary`}
                    className="btn btn-sm btn-warning"
                  >
                    修图汇总
                  </Link>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={(e) => copyLink(accessUrl, e)}
                    title="复制访问链接"
                  >
                    🔗
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={(e) => handleDelete(album._id, e)}
                    title="删除相册"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AlbumList;
