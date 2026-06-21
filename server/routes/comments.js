const express = require('express');
const Comment = require('../models/Comment');
const Photo = require('../models/Photo');
const Album = require('../models/Album');
const { protect } = require('../middleware/auth');

const router = express.Router();

const verifyAlbumAccessForComment = async (photo, req) => {
  const album = await Album.findById(photo.album);
  if (!album) {
    return { allowed: false, status: 404, message: 'Album not found' };
  }

  if (album.expiryDate && new Date() > album.expiryDate) {
    return { allowed: false, status: 403, message: 'Album has expired' };
  }

  if (req.user) {
    if (album.photographer.toString() === req.user._id.toString()) {
      return { allowed: true, album };
    }
  }

  const password = req.body.albumPassword || req.headers['x-album-password'];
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
};

router.post('/', async (req, res) => {
  try {
    const { photoId, author, content, position, isEditingRequest, authorRole, albumPassword } = req.body;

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
    const comments = await Comment.find({ photo: req.params.photoId })
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id).populate({
      path: 'photo',
      populate: {
        path: 'album',
        select: 'photographer',
      },
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const isPhotographer = comment.photo &&
      comment.photo.album &&
      comment.photo.album.photographer &&
      comment.photo.album.photographer.toString() === req.user._id.toString();

    const isAuthor = comment.author === req.user.name || comment.author === req.user.email;

    if (!isPhotographer && !isAuthor) {
      const isSameUserAsPhotographerName = req.user && req.user.name === comment.author;
      if (!isSameUserAsPhotographerName && !isPhotographer) {
        return res.status(403).json({ message: 'Not authorized to delete this comment' });
      }
    }

    await Photo.findByIdAndUpdate(comment.photo._id, {
      $pull: { comments: comment._id },
    });

    await comment.remove();

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
