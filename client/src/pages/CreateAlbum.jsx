import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { albumAPI } from '../services/api.js';

function CreateAlbum() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    clientName: '',
    clientEmail: '',
    password: '',
    expiryDays: '30',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await albumAPI.create(formData);
      navigate(`/albums/${response.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || '创建相册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container" style={{ maxWidth: '600px' }}>
      <div className="login-card">
        <h2>创建新相册</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">相册标题 *</label>
            <input
              type="text"
              className="form-input"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="例如：婚礼摄影 - 张三 & 李四"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">相册描述</label>
            <textarea
              className="form-textarea"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="简要描述本次拍摄内容..."
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">客户姓名 *</label>
              <input
                type="text"
                className="form-input"
                name="clientName"
                value={formData.clientName}
                onChange={handleChange}
                placeholder="客户姓名"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">客户邮箱</label>
              <input
                type="email"
                className="form-input"
                name="clientEmail"
                value={formData.clientEmail}
                onChange={handleChange}
                placeholder="用于发送通知"
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">访问密码</label>
              <input
                type="text"
                className="form-input"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="留空则无需密码"
              />
            </div>

            <div className="form-group">
              <label className="form-label">有效期（天）</label>
              <select
                className="form-select"
                name="expiryDays"
                value={formData.expiryDays}
                onChange={handleChange}
              >
                <option value="">永久有效</option>
                <option value="7">7 天</option>
                <option value="14">14 天</option>
                <option value="30">30 天</option>
                <option value="60">60 天</option>
                <option value="90">90 天</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={() => navigate('/albums')}
            >
              取消
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading ? '创建中...' : '创建相册'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateAlbum;
