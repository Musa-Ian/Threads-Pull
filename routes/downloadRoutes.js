const express = require('express');
const downloadController = require('../controllers/downloadController');

const router = express.Router();

// Main endpoint for downloading media
router.post('/download', downloadController.downloadMedia);

// Stream media directly to client
router.get('/stream', downloadController.streamMedia);

module.exports = router;