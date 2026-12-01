const mongoose = require('mongoose');
const Note = require('../models/Note');

const MAX_NOTE_LENGTH = 2000;

exports.getNotes = async (req, res, next) => {
  try {
    const query = Note.find({ user: req.user._id }).sort({ pinned: -1, updatedAt: -1 });

    if (typeof req.query.limit === 'string' && /^\d+$/.test(req.query.limit)) {
      query.limit(Math.min(Number.parseInt(req.query.limit, 10), 100));
    }

    const notes = await query;
    res.status(200).json({ success: true, count: notes.length, notes });
  } catch (error) {
    next(error);
  }
};

exports.createNote = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Note content is required' });
    }
    if (content.trim().length > MAX_NOTE_LENGTH) {
      return res.status(400).json({ success: false, message: 'Note cannot exceed 2000 characters' });
    }

    const note = await Note.create({ content: content.trim(), user: req.user._id });
    res.status(201).json({ success: true, message: 'Note saved successfully', note });
  } catch (error) {
    next(error);
  }
};

exports.updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid note ID format' });
    }

    const { content } = req.body;
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Note content is required' });
    }
    if (content.trim().length > MAX_NOTE_LENGTH) {
      return res.status(400).json({ success: false, message: 'Note cannot exceed 2000 characters' });
    }

    const note = await Note.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { content: content.trim() } },
      { new: true, runValidators: true }
    );
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, message: 'Note updated successfully', note });
  } catch (error) {
    next(error);
  }
};

exports.setNotePinned = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid note ID format' });
    }
    if (typeof req.body.pinned !== 'boolean') {
      return res.status(400).json({ success: false, message: 'The pinned field must be a boolean' });
    }

    const note = await Note.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { pinned: req.body.pinned } },
      { new: true, runValidators: true }
    );
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

exports.deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid note ID format' });
    }

    const note = await Note.findOneAndDelete({ _id: id, user: req.user._id });
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, message: 'Note deleted successfully', deletedId: id });
  } catch (error) {
    next(error);
  }
};
