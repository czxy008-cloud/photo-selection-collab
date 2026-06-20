import React, { useState } from 'react';
import LazyImage from './LazyImage.jsx';

const STATUS_LABELS = {
  selected: '已选',
  rejected: '淘汰',
  'needs-editing': '需修图',
};

function PhotoGrid({
  photos,
  onPhotoClick,
  onStatusChange,
  selectedIds = [],
  onSelectionChange,
  showCheckbox = true,
  filter,
}) {
  const [hoveredId, setHoveredId] = useState(null);

  const filteredPhotos = filter === 'all'
    ? photos
    : photos.filter((p) => p.status === filter);

  const handleCheckboxChange = (photoId, e) => {
    e.stopPropagation();
    if (onSelectionChange) {
      onSelectionChange(photoId, e.target.checked);
    }
  };

  const handleStatusClick = (photoId, status, e) => {
    e.stopPropagation();
    if (onStatusChange) {
      onStatusChange(photoId, status);
    }
  };

  return (
    <div className="photo-grid">
      {filteredPhotos.map((photo) => (
        <div
          key={photo._id}
          className={`photo-item ${photo.status} ${
            selectedIds.includes(photo._id) ? 'selected' : ''
          }`}
          onClick={() => onPhotoClick && onPhotoClick(photo)}
          onMouseEnter={() => setHoveredId(photo._id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          {showCheckbox && (
            <div className="select-checkbox" onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={selectedIds.includes(photo._id)}
                onChange={(e) => handleCheckboxChange(photo._id, e)}
              />
            </div>
          )}

          {photo.comments && photo.comments.length > 0 && (
            <div className="photo-comment-count">
              💬 {photo.comments.length}
            </div>
          )}

          {photo.status !== 'unselected' && (
            <div className={`photo-status-badge ${photo.status}`}>
              {STATUS_LABELS[photo.status]}
            </div>
          )}

          <LazyImage
            src={`/${photo.thumbnailPath}`}
            alt={photo.originalFilename}
            effect="blur"
          />

          {hoveredId === photo._id && (
            <div className="photo-overlay">
              <div style={{ fontSize: '0.85rem', marginBottom: '8px' }}>
                {photo.originalFilename}
              </div>
              <div className="photo-actions">
                <button
                  className="btn btn-sm btn-success"
                  onClick={(e) => handleStatusClick(photo._id, 'selected', e)}
                >
                  选中
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={(e) => handleStatusClick(photo._id, 'rejected', e)}
                >
                  淘汰
                </button>
                <button
                  className="btn btn-sm btn-warning"
                  onClick={(e) => handleStatusClick(photo._id, 'needs-editing', e)}
                >
                  修图
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default PhotoGrid;
