const Album = require('../models/Album');

const verifyAlbumAccess = async (req, res, next) => {
  try {
    const { accessCode } = req.params;
    const password = req.body.password || req.headers['x-album-password'];

    const album = await Album.findOne({ accessCode }).populate('photographer', 'name email');

    if (!album) {
      return res.status(404).json({ message: 'Album not found' });
    }

    if (album.expiryDate && new Date() > album.expiryDate) {
      return res.status(403).json({ message: 'Album has expired' });
    }

    if (album.password) {
      if (!password) {
        return res.status(401).json({ message: 'Password required', requiresPassword: true });
      }
      const isMatch = await album.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid password' });
      }
    }

    req.album = album;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { verifyAlbumAccess };
