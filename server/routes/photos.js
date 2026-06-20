const express = require('express');
const Photo = require('../models/Photo');
const Comment = require('../models/Comment');
const Album = require('../models/Album');
const { verifyAlbumAccess } = require('../middleware/albumAccess');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['unselected', 'selected', 'rejected', 'needs-editing'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const photo = await Photo.findById(req.params.id);
    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    photo.status = status;
    await photo.save();

    await photo.populate('comments');

    res.json(photo);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.put('/batch-status', async (req, res) => {
  try {
    const { photoIds, status } = req.body;
    const validStatuses = ['unselected', 'selected', 'rejected', 'needs-editing'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    if (!Array.isArray(photoIds) || photoIds.length === 0) {
      return res.status(400).json({ message: 'photoIds must be a non-empty array' });
    }

    const result = await Photo.updateMany(
      { _id: { $in: photoIds } },
      { $set: { status } }
    );

    const updatedPhotos = await Photo.find({ _id: { $in: photoIds } }).populate('comments');

    res.json({
      message: `${result.modifiedCount} photos updated`,
      photos: updatedPhotos,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id)
      .populate('album', 'title accessCode')
      .populate('comments');

    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    res.json(photo);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id).populate('album');

    if (!photo) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    if (photo.album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Comment.deleteMany({ photo: photo._id });

    await Album.findByIdAndUpdate(photo.album._id, {
      $pull: { photos: photo._id },
    });

    await photo.remove();

    res.json({ message: 'Photo deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
