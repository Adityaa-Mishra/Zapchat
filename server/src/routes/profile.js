const express = require('express');
const { getCurrentProfile, updateProfile, getProfileById } = require('../controllers/profileController');
const { updateProfileSchema } = require('../validators/profileValidators');
const { validate } = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/me', getCurrentProfile);
router.put('/me', validate(updateProfileSchema), updateProfile);
router.get('/:id', getProfileById);

module.exports = router;
