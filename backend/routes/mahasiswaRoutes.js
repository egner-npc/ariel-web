const express = require('express');
const router = express.Router();
const mahasiswaController = require('../controllers/mahasiswaController');

router.get('/mahasiswa', mahasiswaController.getAllMahasiswa);
router.get('/mahasiswa/:id', mahasiswaController.getMahasiswaById);
router.post('/mahasiswa', mahasiswaController.createMahasiswa);
router.put('/mahasiswa/:id', mahasiswaController.updateMahasiswa);
router.delete('/mahasiswa/:id', mahasiswaController.deleteMahasiswa);

module.exports = router;