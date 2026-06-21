const express = require('express');
const Photo = require('../models/Photo');
const Comment = require('../models/Comment');
const Album = require('../models/Album');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const verifyAlbumAccessForPhoto = async (photo, req) => {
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

  if (!accessCode && !album.password) {
    return { allowed: false, status: 401, message: 'Album access code required' };
  }

  if (accessCode && accessCode !== album.accessCode) {
    return { allowed: false, status: 401, message: 'Invalid album access code' };
  }

  return { allowed: false, status: 401, message: 'Authentication required' };
};

router.use(optionalAuth);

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

    const access = await verifyAlbumAccessForPhoto(photo, req);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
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

    const samplePhoto = await Photo.findById(photoIds[0]);
    if (!samplePhoto) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    const access = await verifyAlbumAccessForPhoto(samplePhoto, req);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
    }

    const albumId = samplePhoto.album;
    const allPhotos = await Photo.find({ _id: { $in: photoIds }, album: albumId });

    if (allPhotos.length !== photoIds.length) {
      return res.status(400).json({ message: 'Some photos do not belong to the same album' });
    }

    await Photo.updateMany(
      { _id: { $in: photoIds }, album: albumId },
      { $set: { status } }
    );

    const updatedPhotos = await Photo.find({ _id: { $in: photoIds } }).populate('comments');

    res.json({
      message: `${updatedPhotos.length} photos updated`,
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

    const access = await verifyAlbumAccessForPhoto(photo, req);
    if (!access.allowed) {
      return res.status(access.status).json({ message: access.message });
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

    if (!photo.album || photo.album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Comment.deleteMany({ photo: photo._id });
    await Album.findByIdAndUpdate(photo.album._id, {
      $pull: { photos: photo._id },
    });
    await Photo.deleteOne({ _id: photo._id });

    res.json({ message: 'Photo deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
