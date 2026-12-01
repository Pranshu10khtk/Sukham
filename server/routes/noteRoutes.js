const express = require('express');
const {
  getNotes,
  createNote,
  updateNote,
  setNotePinned,
  deleteNote,
} = require('../controllers/noteController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.route('/')
  .get(getNotes)
  .post(createNote);
router.route('/:id')
  .put(updateNote)
  .delete(deleteNote);
router.patch('/:id/pin', setNotePinned);

module.exports = router;
