const express = require('express');
const { signup, login, me } = require('../controllers/authController');
const { signupSchema, loginSchema } = require('../validators/authValidators');
const { validate } = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/me', protect, me);

module.exports = router;
