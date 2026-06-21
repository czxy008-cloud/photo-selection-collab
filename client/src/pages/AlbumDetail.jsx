import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import InfiniteScroll from 'react-infinite-scroll-component';
import { albumAPI, photoAPI } from '../services/api.js';
import PhotoGrid from '../components/PhotoGrid.jsx';
import PhotoViewer from '../components/PhotoViewer.jsx';

function AlbumDetail() {
  const { id } = useParams();
  const [album, setAlbum] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [viewerPhoto, setViewerPhoto] = useState(null);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalPhotos, setTotalPhotos] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadAlbum();
    return () => {
      setPhotos([]);
      setSelectedPhotos([]);
      setPage(1);
      setHasMore(true);
    };
  }, [id]);

  const loadAlbum = async () => {
    try {
      setLoading(true);
      const response = await albumAPI.getById(id, 1, 50);
      setAlbum(response.data);
      setPhotos(response.data.photos || []);
      setTotalPhotos(response.data.pagination?.total || 0);
      setPage(1);
      const pag = response.data.pagination;
      setHasMore(pag ? pag.page < pag.pages : (response.data.photos?.length >= 50));
    } catch (error) {
      console.error('Failed to load album:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMorePhotos = async () => {
    if (!album) return;
    try {
      const nextPage = page + 1;
      const response = await albumAPI.getPhotographerPhotos(id, nextPage, 50);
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
    }
  };

  const handleStatusChange = async (photoId, status) => {
    try {
      const response = await photoAPI.updateStatus(photoId, status);
      setPhotos(photos.map((p) => (p._id === photoId ? response.data : p)));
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
      const response = await photoAPI.batchUpdateStatus(selectedPhotos, status);
      setPhotos(
        photos.map((p) => {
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

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    await uploadFiles(files);
    e.target.value = '';
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length > 0) {
      await uploadFiles(files);
    }
  };

  const uploadFiles = async (files) => {
    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('photos', file));

      const response = await albumAPI.uploadPhotos(id, formData);
      setPhotos((prev) => [...response.data.photos, ...prev]);
      setTotalPhotos((prev) => prev + response.data.photos.length);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const copyLink = () => {
    const accessUrl = `${window.location.origin}/album/${album.accessCode}`;
    navigator.clipboard.writeText(accessUrl);
    alert('链接已复制到剪贴板');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('zh-CN');
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>加载中...</div>;
  }

  if (!album) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>相册不存在</div>;
  }

  const displayedPhotos = filter === 'all'
    ? photos
    : photos.filter((p) => p.status === filter);

  const stats = {
    total: totalPhotos,
    selected: photos.filter((p) => p.status === 'selected').length,
    rejected: photos.filter((p) => p.status === 'rejected').length,
    needsEditing: photos.filter((p) => p.status === 'needs-editing').length,
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1>{album.title}</h1>
          <p style={{ color: '#808080', marginTop: '4px' }}>
            客户：{album.clientName} | 创建于 {formatDate(album.createdAt)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={copyLink}>
            🔗 复制访问链接
          </button>
          <Link
            to={`/albums/${id}/editing-summary`}
            className="btn btn-warning"
          >
            📋 修图汇总
          </Link>
          <button className="btn btn-primary" onClick={handleUploadClick}>
            📤 上传照片
          </button>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '24px' }}>
        <div className="stats-card">
          <div className="stats-value">{stats.total}</div>
          <div className="stats-label">总数</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#10b981' }}>
            {stats.selected}
          </div>
          <div className="stats-label">已选</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#ef4444' }}>
            {stats.rejected}
          </div>
          <div className="stats-label">淘汰</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#f59e0b' }}>
            {stats.needsEditing}
          </div>
          <div className="stats-label">需修图</div>
        </div>
      </div>

      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
        style={{ marginBottom: '24px' }}
        onClick={handleUploadClick}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          multiple
          accept="image/*"
          onChange={handleFileChange}
        />
        {uploading ? (
          <div>
            <p>上传中...</p>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: '50%' }}></div>
            </div>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: '1.2rem', marginBottom: '8px' }}>📁 拖拽照片到此处上传</p>
            <p style={{ color: '#808080', fontSize: '0.9rem' }}>
              或点击选择文件，支持 JPG、PNG、WEBP 格式
            </p>
          </div>
        )}
      </div>

      <div className="filter-bar">
        <span style={{ color: '#808080', fontSize: '0.9rem' }}>筛选：</span>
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
          已选 ({stats.selected})
        </button>
        <button
          className={`filter-btn ${filter === 'rejected' ? 'active' : ''}`}
          onClick={() => setFilter('rejected')}
        >
          淘汰 ({stats.rejected})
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
              {selectedPhotos.length === displayedPhotos.length ? '取消全选' : '全选'}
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
          photos={displayedPhotos}
          onClose={() => setViewerPhoto(null)}
          onNavigate={setViewerPhoto}
          onStatusChange={handleStatusChange}
          clientName={album.clientName}
          albumPassword={undefined}
        />
      )}
    </div>
  );
}

export default AlbumDetail;
