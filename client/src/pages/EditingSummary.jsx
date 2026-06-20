import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { albumAPI } from '../services/api.js';

function EditingSummary() {
  const { id } = useParams();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSummary();
  }, [id]);

  const loadSummary = async () => {
    try {
      const response = await albumAPI.getEditingSummary(id);
      setSummary(response.data);
    } catch (error) {
      console.error('Failed to load summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportAsJSON = () => {
    if (!summary) return;
    const dataStr = JSON.stringify(summary, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${summary.album.title}_修图需求_${new Date().toLocaleDateString('zh-CN')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportAsText = () => {
    if (!summary) return;
    let text = `=== ${summary.album.title} - 修图需求汇总 ===\n\n`;
    text += `客户: ${summary.album.clientName}\n`;
    text += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
    text += `统计: 共${summary.stats.total}张 | 选中${summary.stats.selected}张 | 淘汰${summary.stats.rejected}张 | 需修图${summary.stats.needsEditing}张 | 修图请求${summary.stats.editingRequests}条\n\n`;
    text += `==================================\n\n`;

    summary.photos.forEach((photo, index) => {
      text += `【${index + 1}】${photo.originalFilename}\n`;
      text += `   状态: ${getStatusText(photo.status)}\n`;
      if (photo.comments && photo.comments.length > 0) {
        text += `   修图需求:\n`;
        photo.comments.forEach((comment, ci) => {
          text += `     ${ci + 1}. ${comment.content}\n`;
          text += `        (位置: ${(comment.position.x * 100).toFixed(0)}%, ${(comment.position.y * 100).toFixed(0)}%)\n`;
        });
      }
      text += '\n';
    });

    const dataBlob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${summary.album.title}_修图需求_${new Date().toLocaleDateString('zh-CN')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getStatusText = (status) => {
    const map = {
      selected: '已选中',
      rejected: '已淘汰',
      'needs-editing': '需修图',
      unselected: '未标记',
    };
    return map[status] || status;
  };

  const getStatusColor = (status) => {
    const map = {
      selected: '#10b981',
      rejected: '#ef4444',
      'needs-editing': '#f59e0b',
      unselected: '#808080',
    };
    return map[status] || '#808080';
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>加载中...</div>;
  }

  if (!summary) {
    return <div style={{ textAlign: 'center', padding: '60px', color: '#808080' }}>数据加载失败</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1>修图需求汇总</h1>
          <p style={{ color: '#808080', marginTop: '4px' }}>
            {summary.album.title} - 客户：{summary.album.clientName}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to={`/albums/${id}`} className="btn btn-secondary">
            ← 返回相册
          </Link>
          <button className="btn btn-secondary" onClick={exportAsText}>
            📄 导出 TXT
          </button>
          <button className="btn btn-primary" onClick={exportAsJSON}>
            💾 导出 JSON
          </button>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '32px' }}>
        <div className="stats-card">
          <div className="stats-value">{summary.stats.total}</div>
          <div className="stats-label">照片总数</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#10b981' }}>
            {summary.stats.selected}
          </div>
          <div className="stats-label">已选中</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#ef4444' }}>
            {summary.stats.rejected}
          </div>
          <div className="stats-label">已淘汰</div>
        </div>
        <div className="stats-card">
          <div className="stats-value" style={{ color: '#f59e0b' }}>
            {summary.stats.needsEditing}
          </div>
          <div className="stats-label">需修图</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            需修图照片列表 ({summary.photos.length} 张)
          </h2>
          <div style={{ color: '#808080', fontSize: '0.9rem' }}>
            共 {summary.stats.editingRequests} 条修图请求
          </div>
        </div>

        {summary.photos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#808080' }}>
            暂无需要修图的照片
          </div>
        ) : (
          summary.photos.map((photo, index) => (
            <div key={photo._id} className="editing-summary-item">
              <Link to={`/albums/${id}`}>
                <img src={`/${photo.thumbnailPath}`} alt={photo.originalFilename} />
              </Link>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <strong>
                    #{index + 1} {photo.originalFilename}
                  </strong>
                  <span
                    className="photo-status-badge"
                    style={{
                      backgroundColor: getStatusColor(photo.status),
                      color: 'white',
                      position: 'static',
                    }}
                  >
                    {getStatusText(photo.status)}
                  </span>
                </div>

                {photo.comments && photo.comments.length > 0 && (
                  <ul className="editing-requests-list">
                    {photo.comments.map((comment) => (
                      <li key={comment._id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>
                            <span style={{ color: '#3b82f6', fontWeight: '500' }}>
                              {comment.author}
                            </span>
                            {comment.isEditingRequest && (
                              <span
                                style={{
                                  backgroundColor: 'rgba(245, 158, 11, 0.2)',
                                  color: '#f59e0b',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  marginLeft: '8px',
                                }}
                              >
                                修图
                              </span>
                            )}
                            : {comment.content}
                          </span>
                          <span style={{ color: '#606060', fontSize: '0.8rem' }}>
                            位置: ({(comment.position.x * 100).toFixed(0)}%, {(comment.position.y * 100).toFixed(0)}%)
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div style={{ textAlign: 'right', color: '#808080', fontSize: '0.85rem' }}>
                <div>{photo.width} × {photo.height}</div>
                <div>{(photo.originalSize / 1024 / 1024).toFixed(1)} MB</div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card" style={{ backgroundColor: '#1a1a2e', borderColor: '#2a2a3e' }}>
        <h3 style={{ marginBottom: '16px' }}>📋 导出说明</h3>
        <ul style={{ color: '#a0a0a0', lineHeight: '2' }}>
          <li><strong>TXT 格式：</strong>适合快速查看和打印，包含所有修图需求的文字描述和位置信息</li>
          <li><strong>JSON 格式：</strong>适合程序读取和进一步处理，包含完整的结构化数据</li>
          <li>导出文件包含照片文件名、状态、所有修图评论及坐标位置</li>
        </ul>
      </div>
    </div>
  );
}

export default EditingSummary;
