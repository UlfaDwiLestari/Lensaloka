const express = require('express');
const {
  createInquiry,
  getMyInquiries,
  updateInquiryStatus,
  getReviews,
  createReview,
  updatePhotographerProfile,
  createPortfolio,
  deletePortfolio
} = require('../controllers/interactionController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/inquiries', protect, createInquiry);
router.get('/inquiries/my', protect, getMyInquiries);
router.patch('/inquiries/:id/status', protect, updateInquiryStatus);

router.get('/reviews', getReviews);
router.post('/reviews', protect, createReview);

router.put(
  '/photographers/profile',
  protect,
  requireRole('photographer'),
  updatePhotographerProfile
);
router.post('/portfolios', protect, requireRole('photographer'), createPortfolio);
router.delete('/portfolios/:id', protect, requireRole('photographer'), deletePortfolio);

module.exports = router;
