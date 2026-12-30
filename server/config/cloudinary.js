const cloudinary = require('cloudinary').v2;
const env = require('./env');

if (env.isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const uploadBufferToCloudinary = (buffer, folder = 'barter-social/listings') => {
  if (!env.isCloudinaryConfigured) {
    const err = new Error('Image storage (Cloudinary) is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
};

const deleteFromCloudinary = async (publicId) => {
  if (!env.isCloudinaryConfigured || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    if (!env.isTest) {
      console.error('Cloudinary cleanup failed:', err.message);
    }
  }
};

module.exports = {
  cloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured: () => env.isCloudinaryConfigured,
};
