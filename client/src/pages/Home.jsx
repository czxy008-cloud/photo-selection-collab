import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Home() {
  const [accessCode, setAccessCode] = useState('');
  const navigate = useNavigate();

  const handleAccessAlbum = (e) => {
    e.preventDefault();
    if (accessCode.trim()) {
      navigate(`/album/${accessCode.trim()}`);
    }
  };

  return (
    <div>
      <div className="home-hero">
        <h1>专业照片选片协作平台</h1>
        <p>为摄影师和客户打造的高效选片与反馈协作工具</p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/login" className="btn btn-primary">
            摄影师登录
          </Link>
          <Link to="/albums/create" className="btn btn-secondary">
            创建相册
          </Link>
        </div>
      </div>

      <div className="home-features">
        <div className="feature-card">
          <div className="feature-icon">🔒</div>
          <h3>私密相册</h3>
          <p>生成唯一访问链接，支持密码保护和有效期设置，确保照片安全</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">📍</div>
          <h3>打点评论</h3>
          <p>在照片任意位置添加标记和评论，精准传达修图需求</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">✅</div>
          <h3>在线选片</h3>
          <p>标记选中、淘汰或需修图，支持批量操作，高效便捷</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">📋</div>
          <h3>修图汇总</h3>
          <p>自动整理修图需求列表，支持导出下载，提升工作效率</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">⚡</div>
          <h3>懒加载优化</h3>
          <p>图片懒加载与无限滚动，即使数百张大图也流畅浏览</p>
        </div>
        <div className="feature-icon">
          <div className="feature-icon">🔄</div>
          <h3>实时同步</h3>
          <p>所有标记和评论实时同步，摄影师与客户无缝协作</p>
        </div>
      </div>

      <div className="home-access">
        <h2>客户访问相册</h2>
        <p style={{ color: '#808080', marginTop: '8px' }}>
          输入摄影师提供的访问码进入相册
        </p>
        <form className="home-access-form" onSubmit={handleAccessAlbum}>
          <input
            type="text"
            className="form-input"
            placeholder="请输入访问码"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            访问相册
          </button>
        </form>
      </div>
    </div>
  );
}

export default Home;
