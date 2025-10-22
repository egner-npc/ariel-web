const db = require('../config/database');

// Get all mahasiswa dengan pagination
exports.getAllMahasiswa = (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    let query = `SELECT * FROM mahasiswa`;
    let countQuery = `SELECT COUNT(*) as total FROM mahasiswa`;
    let queryParams = [];

    if (search) {
        query += ` WHERE nama LIKE ? OR nim LIKE ? OR jurusan LIKE ? OR prodi LIKE ?`;
        countQuery += ` WHERE nama LIKE ? OR nim LIKE ? OR jurusan LIKE ? OR prodi LIKE ?`;
        const searchParam = `%${search}%`;
        queryParams = [searchParam, searchParam, searchParam, searchParam];
    }

    query += ` ORDER BY id DESC LIMIT ? OFFSET ?`;
    queryParams.push(limit, offset);

    // Hitung total data
    db.query(countQuery, queryParams.slice(0, search ? 4 : 0), (err, countResult) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Ambil data
        db.query(query, queryParams, (err, results) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json({
                data: results,
                pagination: {
                    currentPage: page,
                    totalPages: totalPages,
                    totalItems: total,
                    itemsPerPage: limit
                }
            });
        });
    });
};

// Get mahasiswa by ID
exports.getMahasiswaById = (req, res) => {
    const { id } = req.params;
    
    db.query('SELECT * FROM mahasiswa WHERE id = ?', [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: 'Mahasiswa tidak ditemukan' });
        }
        res.json(results[0]);
    });
};

// Create new mahasiswa
exports.createMahasiswa = (req, res) => {
    const { nama, nim, jurusan, prodi } = req.body;

    // Validasi
    if (!nama || !nim || !jurusan || !prodi) {
        return res.status(400).json({ message: 'Semua field harus diisi' });
    }

    // Cek apakah NIM sudah ada
    db.query('SELECT * FROM mahasiswa WHERE nim = ?', [nim], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length > 0) {
            return res.status(400).json({ message: 'NIM sudah terdaftar' });
        }

        // Insert data baru
        db.query(
            'INSERT INTO mahasiswa (nama, nim, jurusan, prodi) VALUES (?, ?, ?, ?)',
            [nama, nim, jurusan, prodi],
            (err, results) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                res.status(201).json({ 
                    message: 'Mahasiswa berhasil ditambahkan',
                    id: results.insertId 
                });
            }
        );
    });
};

// Update mahasiswa
exports.updateMahasiswa = (req, res) => {
    const { id } = req.params;
    const { nama, nim, jurusan, prodi } = req.body;

    // Validasi
    if (!nama || !nim || !jurusan || !prodi) {
        return res.status(400).json({ message: 'Semua field harus diisi' });
    }

    // Cek apakah NIM sudah ada (kecuali untuk data yang sama)
    db.query('SELECT * FROM mahasiswa WHERE nim = ? AND id != ?', [nim, id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.length > 0) {
            return res.status(400).json({ message: 'NIM sudah terdaftar' });
        }

        // Update data
        db.query(
            'UPDATE mahasiswa SET nama = ?, nim = ?, jurusan = ?, prodi = ? WHERE id = ?',
            [nama, nim, jurusan, prodi, id],
            (err, results) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                if (results.affectedRows === 0) {
                    return res.status(404).json({ message: 'Mahasiswa tidak ditemukan' });
                }
                res.json({ message: 'Mahasiswa berhasil diupdate' });
            }
        );
    });
};

// Delete mahasiswa
exports.deleteMahasiswa = (req, res) => {
    const { id } = req.params;

    db.query('DELETE FROM mahasiswa WHERE id = ?', [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (results.affectedRows === 0) {
            return res.status(404).json({ message: 'Mahasiswa tidak ditemukan' });
        }
        res.json({ message: 'Mahasiswa berhasil dihapus' });
    });
};