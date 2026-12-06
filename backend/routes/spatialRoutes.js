const express = require('express');
const {
  getCategories,
  getSpots,
  getSpotById,
  matchPhotographersForSpot,
  getPhotographers,
  getPhotographerById
} = require('../controllers/spatialController');

const router = express.Router();

router.get('/categories', getCategories);
router.get('/spots', getSpots);
router.get('/spots/:id', getSpotById);
router.get('/spots/:id/match-photographers', matchPhotographersForSpot);
router.get('/photographers', getPhotographers);
router.get('/photographers/:id', getPhotographerById);

module.exports = router;
