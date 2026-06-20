const express = require('express');
const Comment = require('../models/Comment');
const Photo = require('../models/Photo');

const router = express.Router();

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

router.delete('/:id', async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    await Photo.findByIdAndUpdate(comment.photo, {
      $pull: { comments: comment._id },
    });

    await comment.remove();

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
