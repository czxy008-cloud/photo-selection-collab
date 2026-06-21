const express = require('express');
const Album = require('../models/Album');
const Photo = require('../models/Photo');
const { protect } = require('../middleware/auth');
const { verifyAlbumAccess } = require('../middleware/albumAccess');
const upload = require('../middleware/upload');
const { processImage } = require('../utils/imageProcessor');

const router = express.Router();

const sanitizeAlbum = (albumObj) => {
  const obj = albumObj.toObject ? albumObj.toObject() : { ...albumObj };
  delete obj.password;
  return obj;
};

router.get('/', protect, async (req, res) => {
  try {
    const albums = await Album.find({ photographer: req.user._id })
      .populate('photographer', 'name email')
      .sort({ createdAt: -1 });

    const albumsWithCounts = await Promise.all(
      albums.map(async (album) => {
        const photoCount = await Photo.countDocuments({ album: album._id });
        return {
          ...sanitizeAlbum(album),
          photoCount,
        };
      })
    );

    res.json(albumsWithCounts);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { title, description, clientName, clientEmail, password, expiryDays } = req.body;

    const expiryDate = expiryDays
      ? new Date(Date.now() + parseInt(expiryDays) * 24 * 60 * 60 * 1000)
      : null;

    const album = await Album.create({
      title,
      description,
      clientName,
      clientEmail,
      password: password || undefined,
      expiryDate,
      photographer: req.user._id,
    });

    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    const accessUrl = `${baseUrl}/album/${album.accessCode}`;

    res.status(201).json({
      ...sanitizeAlbum(album),
      accessUrl,
      photographer: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const album = await Album.findById(req.params.id)
      .populate('photographer', 'name email');

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.photographer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const photos = await Photo.find({ album: album._id })
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('comments');

    const totalPhotos = await Photo.countDocuments({ album: album._id });

    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    const accessUrl = `${baseUrl}/album/${album.accessCode}`;

    res.json({
      ...sanitizeAlbum(album),
      accessUrl,
      photos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalPhotos,
        pages: Math.ceil(totalPhotos / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:id/photographer-photos', protect, async (req, res) => {
  try {
    const album = await Album.findById(req.params.id);

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const photos = await Photo.find({ album: album._id })
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('comments');

    const total = await Photo.countDocuments({ album: album._id });

    res.json({
      photos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const album = await Album.findById(req.params.id);

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Photo.deleteMany({ album: album._id });
    await Album.deleteOne({ _id: album._id });

    res.json({ message: 'Album deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/access/:accessCode', verifyAlbumAccess, async (req, res) => {
  try {
    const album = await Album.findOne({ accessCode: req.params.accessCode })
      .populate('photographer', 'name email');

    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const photos = await Photo.find({ album: album._id })
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('comments');

    const totalPhotos = await Photo.countDocuments({ album: album._id });

    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';

    res.json({
      ...sanitizeAlbum(album),
      accessUrl: `${baseUrl}/album/${album.accessCode}`,
      photos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalPhotos,
        pages: Math.ceil(totalPhotos / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:accessCode/photos', verifyAlbumAccess, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const photos = await Photo.find({ album: req.album._id })
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('comments');

    const total = await Photo.countDocuments({ album: req.album._id });

    res.json({
      photos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.post('/:id/upload', protect, upload.array('photos', 100), async (req, res) => {
  try {
    const album = await Album.findById(req.params.id);

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const uploadedPhotos = [];

    for (const file of req.files) {
      const processed = await processImage(file.path, album._id);

      const photo = await Photo.create({
        album: album._id,
        originalFilename: file.originalname,
        originalPath: file.path,
        thumbnailPath: processed.thumbnailPath,
        previewPath: processed.previewPath,
        originalSize: file.size,
        width: processed.width,
        height: processed.height,
        mimeType: file.mimetype,
      });

      album.photos.push(photo._id);
      uploadedPhotos.push(photo);
    }

    await album.save();

    res.status(201).json({
      message: `${uploadedPhotos.length} photos uploaded successfully`,
      photos: uploadedPhotos,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/:id/editing-summary', protect, async (req, res) => {
  try {
    const album = await Album.findById(req.params.id);

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.photographer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const photosNeedsEditing = await Photo.find({
      album: album._id,
      $or: [{ status: 'needs-editing' }, { 'comments.isEditingRequest': true }],
    })
      .populate({
        path: 'comments',
        match: { isEditingRequest: true },
      })
      .sort({ uploadedAt: -1 });

    const selectedPhotos = await Photo.countDocuments({
      album: album._id,
      status: 'selected',
    });

    const rejectedPhotos = await Photo.countDocuments({
      album: album._id,
      status: 'rejected',
    });

    const editingRequestsCount = await Photo.countDocuments({
      album: album._id,
      'comments.isEditingRequest': true,
    });

    res.json({
      album: {
        title: album.title,
        clientName: album.clientName,
      },
      stats: {
        total: album.photos.length,
        selected: selectedPhotos,
        rejected: rejectedPhotos,
        needsEditing: photosNeedsEditing.length,
        editingRequests: editingRequestsCount,
      },
      photos: photosNeedsEditing,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
