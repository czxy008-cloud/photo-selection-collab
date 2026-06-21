import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import InfiniteScroll from 'react-infinite-scroll-component';
import { albumAPI, photoAPI } from '../services/api.js';
import PhotoGrid from '../components/PhotoGrid.jsx';
import PhotoViewer from '../components/PhotoViewer.jsx';

function AlbumViewer() {
  const { accessCode } = useParams();
  const [album, setAlbum] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [viewerPhoto, setViewerPhoto] = useState(null);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalPhotos, setTotalPhotos] = useState(0);
  const [loading, setLoading] = useState(true);
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [savedPassword, setSavedPassword] = useState('');
  const [error, setError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    accessAlbum(savedPassword || passwordInput);
    return () => {
      setPhotos([]);
      setSelectedPhotos([]);
      setPage(1);
      setHasMore(true);
    };
  }, [accessCode]);

  const accessAlbum = async (pwd = '') => {
    try {
      setLoading(true);
      setError('');
      const response = await albumAPI.access(accessCode, pwd);
      setAlbum(response.data);
      setPhotos(response.data.photos || []);
      setTotalPhotos(response.data.pagination?.total || 0);
      setPage(1);
      const pag = response.data.pagination;
      setHasMore(pag ? pag.page < pag.pages : (response.data.photos?.length >= 50));
      setIsAuthenticated(true);
      setRequiresPassword(false);
      if (pwd) {
        setSavedPassword(pwd);
      }
    } catch (error) {
      if (error.response?.data?.requiresPassword) {
        setRequiresPassword(true);
      } else {
        setError(error.response?.data?.message || '访问相册失败');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    accessAlbum(passwordInput);
  };

  const loadMorePhotos = async () => {
    if (!album) return;
    try {
      const nextPage = page + 1;
      const response = await albumAPI.getPhotos(
        accessCode,
        savedPassword,
        nextPage,
        50
      );
      const newPhotos = response.data.photos;
      const pag = response.data.pagination;
      setPhotos((prev) => {
        const combined = [...prev, ...newPhotos];
        if (pag) {
          setHasMore(pag.page < pag.pages && combined.length < pag.total);
        } else {
          setHasMore(newPhotos.length > 0 && combined.length < totalPhotos);
        }
        return combined;
      });
      if (newPhotos.length > 0) {
        setPage(nextPage);
      }
    } catch (error) {
      console.error('Failed to load more photos:', error);
      setError('加载更多失败：' + (error.response?.data?.message || error.message));
    }
  };

  const handleStatusChange = async (photoId, status) => {
    try {
      const response = await photoAPI.updateStatus(photoId, status, savedPassword, accessCode);
      setPhotos((prev) => prev.map((p) => (p._id === photoId ? response.data : p)));
      if (viewerPhoto && viewerPhoto._id === photoId) {
        setViewerPhoto(response.data);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('更新失败：' + (error.response?.data?.message || error.message));
    }
  };

  const handleBatchStatus = async (status) => {
    if (selectedPhotos.length === 0) {
      alert('请先选择照片');
      return;
    }
    try {
      const response = await photoAPI.batchUpdateStatus(selectedPhotos, status, savedPassword, accessCode);
      setPhotos((prev) =>
        prev.map((p) => {
          const updated = response.data.photos.find((up) => up._id === p._id);
          return updated || p;
        })
      );
      setSelectedPhotos([]);
    } catch (error) {
      console.error('Failed to batch update:', error);
      alert('批量更新失败：' + (error.response?.data?.message || error.message));
    }
  };

  const handleSelectionChange = (photoId, checked) => {
    if (checked) {
      setSelectedPhotos((prev) => [...prev, photoId]);
    } else {
      setSelectedPhotos((prev) => prev.filter((pid) => pid !== photoId));
    }
  };

  const handleSelectAll = () => {
    const filteredPhotos = filter === 'all'
      ? photos
      : photos.filter((p) => p.status === filter);

    if (selectedPhotos.length === filteredPhotos.length) {
      setSelectedPhotos([]);
    } else {
      setSelectedPhotos(filteredPhotos.map((p) => p._id));
    }
  };

  const filteredPhotos = filter === 'all'
    ? photos
    : photos.filter((p) => p.status === filter);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>加载中...</div>;
  }

  if (requiresPassword) {
    return (
      <div className="password-prompt">
        <div className="login-card">
          <h2>相册访问密码</h2>
          <p style={{ color: '#808080', marginBottom: '20px', textAlign: 'center' }}>
            该相册受密码保护，请输入访问密码
          </p>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <input
                type="password"
                className="form-input"
                placeholder="请输入密码"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              访问相册
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <div className="alert alert-error" style={{ maxWidth: '400px', margin: '0 auto' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !album) {
    return null;
  }

  const stats = {
    total: totalPhotos,
    selected: photos.filter((p) => p.status === 'selected').length,
    rejected: photos.filter((p) => p.status === 'rejected').length,
    needsEditing: photos.filter((p) => p.status === 'needs-editing').length,
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  const isExpired = album.expiryDate && new Date() > new Date(album.expiryDate);

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1>{album.title}</h1>
        {album.description && (
          <p style={{ color: '#a0a0a0', marginTop: '8px' }}>{album.description}</p>
        )}
        <p style={{ color: '#808080', marginTop: '8px', fontSize: '0.9rem' }}>
          摄影师：{album.photographer?.name} | {album.photographer?.email}
          {album.expiryDate && (
            <span style={{ marginLeft: '16px', color: isExpired ? '#ef4444' : 'inherit' }}>
              | 有效期至：{formatDate(album.expiryDate)}
            </span>
          )}
        </p>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '24px' }}>
        <div className="stats-card">
          <div className="stats-value">{stats.total}</div>
          <div className="stats-label">照片总数</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#10b981' }}>
            {stats.selected}
          </div>
          <div className="stats-label">已选中</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#ef4444' }}>
            {stats.rejected}
          </div>
          <div className="stats-label">已淘汰</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#f59e0b' }}>
            {stats.needsEditing}
          </div>
          <div className="stats-label">需修图</div>
        </div>
      </div>

      <div style={{ marginBottom: '16px', padding: '16px', backgroundColor: '#1a1a2e', borderRadius: '8px', border: '1px solid #2a2a3e' }}>
        <p style={{ color: '#a0a0a0', fontSize: '0.9rem' }}>
          💡 <strong>操作提示：</strong>勾选照片后可批量操作；鼠标悬停在照片上可快速标记；点击照片可查看大图并添加评论。
        </p>
      </div>

      <div className="filter-bar">
        <span style={{ color: '#808080', fontSize: '0.9rem' }}>查看：</span>
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          全部 ({stats.total})
        </button>
        <button
          className={`filter-btn ${filter === 'unselected' ? 'active' : ''}`}
          onClick={() => setFilter('unselected')}
        >
          未标记 ({stats.total - stats.selected - stats.rejected - stats.needsEditing})
        </button>
        <button
          className={`filter-btn ${filter === 'selected' ? 'active' : ''}`}
          onClick={() => setFilter('selected')}
        >
          我选中的 ({stats.selected})
        </button>
        <button
          className={`filter-btn ${filter === 'rejected' ? 'active' : ''}`}
          onClick={() => setFilter('rejected')}
        >
          我淘汰的 ({stats.rejected})
        </button>
        <button
          className={`filter-btn ${filter === 'needs-editing' ? 'active' : ''}`}
          onClick={() => setFilter('needs-editing')}
        >
          需修图 ({stats.needsEditing})
        </button>
      </div>

      {selectedPhotos.length > 0 && (
        <div className="batch-toolbar">
          <div>
            已选择 <strong>{selectedPhotos.length}</strong> 张照片
            <button
              className="btn btn-sm btn-secondary"
              style={{ marginLeft: '12px' }}
              onClick={handleSelectAll}
            >
              {selectedPhotos.length === filteredPhotos.length ? '取消全选' : '全选'}
            </button>
          </div>
          <div className="batch-toolbar-actions">
            <button
              className="btn btn-sm btn-success"
              onClick={() => handleBatchStatus('selected')}
            >
              批量选中
            </button>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => handleBatchStatus('rejected')}
            >
              批量淘汰
            </button>
            <button
              className="btn btn-sm btn-warning"
              onClick={() => handleBatchStatus('needs-editing')}
            >
              批量需修图
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleBatchStatus('unselected')}
            >
              取消标记
            </button>
          </div>
        </div>
      )}

      <InfiniteScroll
        dataLength={photos.length}
        next={loadMorePhotos}
        hasMore={hasMore}
        loader={<div className="loading-more">加载更多...</div>}
        endMessage={<div className="end-message">已经到底啦～ 共 {stats.total} 张照片</div>}
        scrollThreshold={0.8}
      >
        <PhotoGrid
          photos={photos}
          filter={filter}
          selectedIds={selectedPhotos}
          onSelectionChange={handleSelectionChange}
          onPhotoClick={setViewerPhoto}
          onStatusChange={handleStatusChange}
          showCheckbox={true}
        />
      </InfiniteScroll>

      {viewerPhoto && (
        <PhotoViewer
          photo={viewerPhoto}
          photos={filteredPhotos}
          onClose={() => setViewerPhoto(null)}
          onNavigate={setViewerPhoto}
          onStatusChange={handleStatusChange}
          clientName={album.clientName}
          albumPassword={savedPassword}
          albumAccessCode={accessCode}
        />
      )}
    </div>
  );
}

export default AlbumViewer;
