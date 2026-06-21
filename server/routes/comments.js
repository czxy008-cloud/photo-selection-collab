const express = require('express');
const Comment = require('../models/Comment');
const Photo = require('../models/Photo');
const Album = require('../models/Album');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const verifyAlbumAccessForComment = async (photo, req) => {
  const album = await Album.findById(photo.album);
  if (!album) {
    return { allowed: false, status: 404, message: 'Album not found' };
  }

  if (album.expiryDate && new Date() > album.expiryDate) {
    return { allowed: false, status: 403, message: 'Album has expired' };
  }

  if (req.user && album.photographer.toString() === req.user._id.toString()) {
    return { allowed: true, album };
  }

  const accessCode = req.headers['x-album-accesscode']
    || req.query.albumAccessCode
    || req.body.albumAccessCode;

  const password = req.headers['x-album-password']
    || req.query.albumPassword
    || req.body.albumPassword;

  if (accessCode && accessCode === album.accessCode) {
    if (album.password) {
      if (!password) {
        return { allowed: false, status: 401, message: 'Album password required' };
      }
      const isMatch = await album.comparePassword(password);
      if (!isMatch) {
        return { allowed: false, status: 401, message: 'Invalid album password' };
      }
    }
    return { allowed: true, album };
  }

  return { allowed: false, status: 401, message: 'Authentication required' };
};

router.use(optionalAuth);

router.post('/', async (req, res) => {
  try {
    const { photoId, author, content, position, isEditingRequest, authorRole } = req.body;

    if (!photoId || !author || !content || !position || position.x === undefined || position.y === undefined) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const photo = await Photo.findById(photoId);
    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    const access = await verifyAlbumAccessForComment(photo, req);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
    }

    const comment = await Comment.create({
      photo: photoId,
      author,
      authorRole: authorRole || 'client',
      content,
      position: {
        x: parseFloat(position.x),
        y: parseFloat(position.y),
      },
      isEditingRequest: isEditingRequest || false,
    });

    photo.comments.push(comment._id);
    await photo.save();

    if (isEditingRequest && photo.status !== 'needs-editing') {
      photo.status = 'needs-editing';
      await photo.save();
    }

    await photo.populate('comments');

    res.status(201).json({
      comment,
      photo,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/photo/:photoId', async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.photoId);
    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    const access = await verifyAlbumAccessForComment(photo, req);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
    }

    const comments = await Comment.find({ photo: req.params.photoId })
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', optionalAuth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id).populate({
      path: 'photo',
      populate: {
        path: 'album',
        select: 'photographer accessCode',
      },
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    let allowed = false;

    if (req.user) {
      if (comment.photo && comment.photo.album &&
          comment.photo.album.photographer &&
          comment.photo.album.photographer.toString() === req.user._id.toString()) {
        allowed = true;
      }
      if (!allowed && req.user.name === comment.author) {
        allowed = true;
      }
      if (!allowed && req.user.email === comment.author) {
        allowed = true;
      }
    }

    if (!allowed) {
      const accessCode = req.headers['x-album-accesscode'] || req.query.albumAccessCode;
      if (comment.photo && comment.photo.album &&
          comment.photo.album.accessCode === accessCode) {
        const password = req.headers['x-album-password'] || req.query.albumPassword;
        if (comment.photo.album.photographer) {
          // 相册所有者通过optionalAuth已经验证过了，这里检查客户端是否是作者本人
          allowed = false; // 仅删除自己的评论
        }
      }
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await Photo.findByIdAndUpdate(comment.photo._id, {
      $pull: { comments: comment._id },
    });

    await Comment.deleteOne({ _id: comment._id });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
