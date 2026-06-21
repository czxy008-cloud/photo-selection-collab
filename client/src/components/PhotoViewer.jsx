import React, { useState, useRef, useEffect } from 'react';
import LazyImage from './LazyImage.jsx';
import { commentAPI } from '../services/api.js';

function PhotoViewer({ photo, photos, onClose, onNavigate, onStatusChange, clientName, albumPassword, albumAccessCode }) {
  const [comments, setComments] = useState(photo?.comments || []);
  const [newComment, setNewComment] = useState('');
  const [isEditingRequest, setIsEditingRequest] = useState(false);
  const [clickPosition, setClickPosition] = useState(null);
  const [author, setAuthor] = useState(clientName || '客户');
  const imageRef = useRef(null);

  const currentIndex = photos.findIndex((p) => p._id === photo?._id);

  useEffect(() => {
    setComments(photo?.comments || []);
  }, [photo]);

  const handleImageClick = (e) => {
    if (!imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setClickPosition({ x, y });
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !clickPosition) return;

    try {
      const response = await commentAPI.create({
        photoId: photo._id,
        author,
        content: newComment,
        position: clickPosition,
        isEditingRequest,
        authorRole: 'client',
        albumPassword: albumPassword || undefined,
        albumAccessCode: albumAccessCode || undefined,
      }, albumAccessCode, albumPassword);

      setComments(response.data.photo.comments);
      setNewComment('');
      setClickPosition(null);
      setIsEditingRequest(false);

      if (onStatusChange && isEditingRequest) {
        onStatusChange(photo._id, 'needs-editing');
      }
    } catch (error) {
      console.error('Failed to add comment:', error);
      alert('添加评论失败：' + (error.response?.data?.message || error.message));
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      onNavigate && onNavigate(photos[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (currentIndex < photos.length - 1) {
      onNavigate && onNavigate(photos[currentIndex + 1]);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, photos]);

  if (!photo) return null;

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-info">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>{photo.originalFilename}</strong>
              <span style={{ marginLeft: '12px', color: '#808080' }}>
                {currentIndex + 1} / {photos.length}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn btn-sm btn-success"
                onClick={() => onStatusChange && onStatusChange(photo._id, 'selected')}
              >
                选中
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => onStatusChange && onStatusChange(photo._id, 'rejected')}
              >
                淘汰
              </button>
              <button
                className="btn btn-sm btn-warning"
                onClick={() => onStatusChange && onStatusChange(photo._id, 'needs-editing')}
              >
                需修图
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <div
              className="modal-image-container"
              onClick={handleImageClick}
              style={{ cursor: 'crosshair' }}
            >
              <img
                ref={imageRef}
                src={`/${photo.previewPath}`}
                alt={photo.originalFilename}
                style={{ display: 'block' }}
                draggable={false}
              />

              {comments.map((comment, index) => (
                <div
                  key={comment._id}
                  className={`comment-marker ${comment.isEditingRequest ? 'editing' : ''}`}
                  style={{
                    left: `${comment.position.x * 100}%`,
                    top: `${comment.position.y * 100}%`,
                  }}
                  title={comment.content}
                >
                  {index + 1}
                </div>
              ))}

              {clickPosition && (
                <div
                  className="comment-marker"
                  style={{
                    left: `${clickPosition.x * 100}%`,
                    top: `${clickPosition.y * 100}%`,
                    backgroundColor: '#3b82f6',
                  }}
                >
                  +
                </div>
              )}
            </div>

            <button className="modal-close" onClick={onClose}>
              ×
            </button>

            {currentIndex > 0 && (
              <button className="modal-nav prev" onClick={handlePrev}>
                ‹
              </button>
            )}
            {currentIndex < photos.length - 1 && (
              <button className="modal-nav next" onClick={handleNext}>
                ›
              </button>
            )}
          </div>

          <div className="comments-panel">
            <h3 style={{ marginBottom: '16px' }}>评论 ({comments.length})</h3>

            {comments.length === 0 ? (
              <p style={{ color: '#808080', fontSize: '0.9rem' }}>
                点击图片任意位置添加评论
              </p>
            ) : (
              comments.map((comment, index) => (
                <div key={comment._id} className="comment-item">
                  <div className="comment-header">
                    <span className="comment-author">
                      #{index + 1} {comment.author}
                    </span>
                    {comment.isEditingRequest && (
                      <span className="comment-editing-tag">修图需求</span>
                    )}
                  </div>
                  <p className="comment-content">{comment.content}</p>
                </div>
              ))
            )}

            <form className="add-comment-form" onSubmit={handleAddComment}>
              <div className="form-group">
                <label className="form-label">您的称呼</label>
                <input
                  type="text"
                  className="form-input"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="输入您的名字"
                />
              </div>

              {clickPosition ? (
                <>
                  <div className="form-group">
                    <label className="form-label">评论内容</label>
                    <textarea
                      className="form-textarea"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="输入您的评论或修图需求..."
                      autoFocus
                    />
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isEditingRequest}
                      onChange={(e) => setIsEditingRequest(e.target.checked)}
                    />
                    <span style={{ fontSize: '0.9rem' }}>标记为修图需求</span>
                  </label>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      提交
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setClickPosition(null)}
                    >
                      取消
                    </button>
                  </div>
                </>
              ) : (
                <p style={{ color: '#808080', fontSize: '0.9rem', textAlign: 'center' }}>
                  点击图片选择位置
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="modal-toolbar">
          <div style={{ color: '#808080', fontSize: '0.9rem' }}>
            💡 提示：使用 ← → 键切换图片，ESC 关闭
          </div>
          <div style={{ color: '#808080', fontSize: '0.9rem' }}>
            尺寸：{photo.width} × {photo.height}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PhotoViewer;
