const express = require('express');
const { getFavourites, toggleFavourite } = require('../controllers/favouriteController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getFavourites);
router.post('/:listingId', toggleFavourite);

module.exports = router;
