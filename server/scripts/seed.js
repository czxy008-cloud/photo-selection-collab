require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const User = require('../models/User');
const Album = require('../models/Album');
const Photo = require('../models/Photo');
const Comment = require('../models/Comment');

const connectDB = require('../config/database');

const generateSampleImage = async (outputPath, width, height, color) => {
  await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: color,
    },
  })
    .jpeg({ quality: 80 })
    .toFile(outputPath);
};

const seedData = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    await Comment.deleteMany({});
    await Photo.deleteMany({});
    await Album.deleteMany({});
    await User.deleteMany({});

    console.log('Creating sample photographer user...');
    const photographer = await User.create({
      name: '张明',
      email: 'photographer@example.com',
      password: 'password123',
      role: 'photographer',
      company: '光影工作室',
      phone: '13800138000',
    });
    console.log('Photographer created:', photographer.email, '/ password123');

    console.log('Creating sample client user...');
    const client = await User.create({
      name: '李婷',
      email: 'client@example.com',
      password: 'password123',
      role: 'client',
      phone: '13900139000',
    });

    console.log('Creating albums...');
    const albumsData = [
      {
        title: '婚礼摄影 - 李婷 & 王强',
        description: '2024年春季婚礼全程跟拍',
        clientName: '李婷',
        clientEmail: 'client@example.com',
        password: 'wedding2024',
        expiryDays: 30,
        photoCount: 25,
      },
      {
        title: '个人写真 - 刘小姐',
        description: '户外个人艺术写真',
        clientName: '刘芳',
        clientEmail: 'liufang@example.com',
        password: null,
        expiryDays: 14,
        photoCount: 18,
      },
      {
        title: '家庭合影 - 王先生一家',
        description: '全家福及亲子照',
        clientName: '王先生',
        clientEmail: 'wangfamily@example.com',
        password: 'family2024',
        expiryDays: 60,
        photoCount: 30,
      },
    ];

    const colors = [
      { r: 139, g: 69, b: 19 },
      { r: 70, g: 130, b: 180 },
      { r: 60, g: 179, b: 113 },
      { r: 255, g: 165, b: 0 },
      { r: 148, g: 0, b: 211 },
      { r: 220, g: 20, b: 60 },
      { r: 47, g: 79, b: 79 },
      { r: 255, g: 215, b: 0 },
    ];

    for (const albumData of albumsData) {
      console.log(`Creating album: ${albumData.title}...`);

      const expiryDate = new Date(Date.now() + albumData.expiryDays * 24 * 60 * 60 * 1000);

      const album = await Album.create({
        title: albumData.title,
        description: albumData.description,
        clientName: albumData.clientName,
        clientEmail: albumData.clientEmail,
        password: albumData.password,
        expiryDate,
        photographer: photographer._id,
      });

      const albumDir = path.join(__dirname, '../../uploads');
      const originalsDir = path.join(albumDir, 'originals');
      const thumbsDir = path.join(albumDir, 'thumbnails', album._id.toString());
      const previewsDir = path.join(albumDir, 'previews', album._id.toString());

      [originalsDir, thumbsDir, previewsDir].forEach((dir) => {
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
      });

      const statuses = ['unselected', 'selected', 'rejected', 'needs-editing'];

      for (let i = 0; i < albumData.photoCount; i++) {
        const filename = `photo_${album._id}_${i + 1}.jpg`;
        const originalPath = path.join(originalsDir, filename);
        const thumbPath = path.join(thumbsDir, `thumb_${filename}`);
        const previewPath = path.join(previewsDir, `preview_${filename}`);

        const color = colors[i % colors.length];
        const colorVariant = {
          r: Math.min(255, color.r + (i * 10) % 50),
          g: Math.min(255, color.g + (i * 15) % 50),
          b: Math.min(255, color.b + (i * 8) % 50),
        };

        await generateSampleImage(originalPath, 2400, 1600, colorVariant);
        await generateSampleImage(thumbPath, 300, 200, colorVariant);
        await generateSampleImage(previewPath, 1200, 800, colorVariant);

        const statusIndex = i % 8 === 0 ? 3 : i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0;

        const photo = await Photo.create({
          album: album._id,
          originalFilename: `照片_${String(i + 1).padStart(4, '0')}.jpg`,
          originalPath: `uploads/originals/${filename}`,
          thumbnailPath: `uploads/thumbnails/${album._id}/thumb_${filename}`,
          previewPath: `uploads/previews/${album._id}/preview_${filename}`,
          originalSize: Math.floor(Math.random() * 5000000) + 1000000,
          width: 2400,
          height: 1600,
          mimeType: 'image/jpeg',
          status: statuses[statusIndex],
        });

        album.photos.push(photo._id);

        if (statuses[statusIndex] === 'needs-editing' || i % 4 === 0) {
          const commentPositions = [
            { x: 0.25, y: 0.3 },
            { x: 0.7, y: 0.5 },
            { x: 0.4, y: 0.75 },
          ];
          const commentContents = [
            '这里需要调整一下亮度',
            '请把背景再虚化一些',
            '麻烦修一下皮肤',
            '色彩可以再暖一点',
            '请把人物再瘦一点',
            '这张构图很好，保持原样',
          ];

          const numComments = Math.floor(Math.random() * 2) + 1;
          for (let j = 0; j < numComments; j++) {
            const pos = commentPositions[(i + j) % commentPositions.length];
            const content = commentContents[(i * 3 + j) % commentContents.length];

            const comment = await Comment.create({
              photo: photo._id,
              author: albumData.clientName,
              authorRole: 'client',
              content,
              position: pos,
              isEditingRequest: statuses[statusIndex] === 'needs-editing',
            });

            photo.comments.push(comment._id);
          }
          await photo.save();
        }
      }

      await album.save();
      console.log(`  Album created with ${albumData.photoCount} photos`);
      console.log(`  Access URL: /album/${album.accessCode}`);
      console.log(`  Password: ${albumData.password || '无密码'}`);
    }

    console.log('\n=== 种子数据创建完成 ===');
    console.log('\n摄影师登录账号:');
    console.log('  邮箱: photographer@example.com');
    console.log('  密码: password123');
    console.log('\n客户登录账号:');
    console.log('  邮箱: client@example.com');
    console.log('  密码: password123');
    console.log('\n现在可以运行: npm run dev 启动开发服务器');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
