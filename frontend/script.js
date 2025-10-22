// Konfigurasi API
const API_BASE_URL = 'http://localhost:3000/api';

// Elemen DOM
const form = document.getElementById('mahasiswa-form');
const tableBody = document.getElementById('mahasiswa-tbody');
const searchInput = document.getElementById('search-input');
const resetSearchBtn = document.getElementById('reset-search');
const paginationContainer = document.getElementById('pagination');
const toast = document.getElementById('toast');
const deleteModal = document.getElementById('delete-modal');
const confirmDeleteBtn = document.getElementById('confirm-delete');
const cancelDeleteBtn = document.getElementById('cancel-delete');
const closeModalBtn = document.querySelector('.close');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

// State aplikasi
let currentPage = 1;
let currentSearch = '';
let mahasiswaToDelete = null;
let isEditing = false;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    loadMahasiswa();
    
    form.addEventListener('submit', handleFormSubmit);
    searchInput.addEventListener('input', handleSearch);
    resetSearchBtn.addEventListener('click', resetSearch);
    confirmDeleteBtn.addEventListener('click', confirmDelete);
    cancelDeleteBtn.addEventListener('click', closeModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', resetForm);
    
    // Tutup modal ketika klik di luar konten modal
    window.addEventListener('click', (e) => {
        if (e.target === deleteModal) {
            closeModal();
        }
    });
});

// Fungsi untuk memuat data mahasiswa
async function loadMahasiswa(page = 1, search = '') {
    try {
        showLoading(true);
        
        const params = new URLSearchParams({
            page: page,
            limit: 10,
            ...(search && { search: search })
        });
        
        const response = await fetch(`${API_BASE_URL}/mahasiswa?${params}`);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'Gagal memuat data');
        }
        
        displayMahasiswa(result.data);
        displayPagination(result.pagination);
        updateTableInfo(result.pagination);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Fungsi untuk menampilkan data mahasiswa di tabel
function displayMahasiswa(data) {
    if (data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>Tidak ada data mahasiswa ditemukan</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = data.map((mahasiswa, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(mahasiswa.nama)}</td>
            <td>${escapeHtml(mahasiswa.nim)}</td>
            <td>${escapeHtml(mahasiswa.jurusan)}</td>
            <td>${escapeHtml(mahasiswa.prodi)}</td>
            <td class="actions">
                <button class="btn btn-primary btn-sm" onclick="editMahasiswa(${mahasiswa.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-danger btn-sm" onclick="showDeleteModal(${mahasiswa.id}, '${escapeHtml(mahasiswa.nama)}')">
                    <i class="fas fa-trash"></i> Hapus
                </button>
            </td>
        </tr>
    `).join('');
}

// Fungsi untuk menampilkan pagination
function displayPagination(pagination) {
    const { currentPage, totalPages } = pagination;
    
    let paginationHTML = '';
    
    // Tombol Previous
    paginationHTML += `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Tombol halaman
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button onclick="changePage(${i})" class="${i === currentPage ? 'active' : ''}">
                ${i}
            </button>
        `;
    }
    
    // Tombol Next
    paginationHTML += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    paginationContainer.innerHTML = paginationHTML;
}

// Fungsi untuk mengubah halaman
function changePage(page) {
    currentPage = page;
    loadMahasiswa(currentPage, currentSearch);
}

// Fungsi untuk menangani pencarian
function handleSearch(e) {
    const searchTerm = e.target.value;
    currentSearch = searchTerm;
    currentPage = 1;
    
    // Debounce pencarian
    clearTimeout(handleSearch.timeout);
    handleSearch.timeout = setTimeout(() => {
        loadMahasiswa(currentPage, currentSearch);
    }, 500);
}

// Fungsi untuk mereset pencarian
function resetSearch() {
    searchInput.value = '';
    currentSearch = '';
    currentPage = 1;
    loadMahasiswa();
}

// Fungsi untuk menangani submit form
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Validasi form
    if (!validateForm()) {
        return;
    }
    
    const formData = new FormData(form);
    const data = {
        nama: formData.get('nama').trim(),
        nim: formData.get('nim').trim(),
        jurusan: formData.get('jurusan').trim(),
        prodi: formData.get('prodi').trim()
    };
    
    try {
        showLoading(true);
        
        let response;
        if (isEditing) {
            const id = document.getElementById('mahasiswa-id').value;
            response = await fetch(`${API_BASE_URL}/mahasiswa/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
        } else {
            response = await fetch(`${API_BASE_URL}/mahasiswa`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
        }
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'Terjadi kesalahan');
        }
        
        showToast(
            isEditing ? 'Data mahasiswa berhasil diupdate' : 'Data mahasiswa berhasil ditambahkan',
            'success'
        );
        
        resetForm();
        loadMahasiswa(currentPage, currentSearch);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// Fungsi validasi form
function validateForm() {
    let isValid = true;
    const errors = {};
    
    // Reset error messages
    document.querySelectorAll('.error-message').forEach(el => {
        el.textContent = '';
    });
    
    // Validasi Nama
    const nama = document.getElementById('nama').value.trim();
    if (!nama) {
        errors.nama = 'Nama harus diisi';
        isValid = false;
    } else if (nama.length < 2) {
        errors.nama = 'Nama minimal 2 karakter';
        isValid = false;
    }
    
    // Validasi NIM
    const nim = document.getElementById('nim').value.trim();
    if (!nim) {
        errors.nim = 'NIM harus diisi';
        isValid = false;
    } else if (!/^\d+$/.test(nim)) {
        errors.nim = 'NIM harus berupa angka';
        isValid = false;
    }
    
    // Validasi Jurusan
    const jurusan = document.getElementById('jurusan').value.trim();
    if (!jurusan) {
        errors.jurusan = 'Jurusan harus diisi';
        isValid = false;
    }
    
    // Validasi Prodi
    const prodi = document.getElementById('prodi').value.trim();
    if (!prodi) {
        errors.prodi = 'Program studi harus diisi';
        isValid = false;
    }
    
    // Tampilkan error messages
    Object.keys(errors).forEach(field => {
        const errorElement = document.getElementById(`${field}-error`);
        if (errorElement) {
            errorElement.textContent = errors[field];
        }
    });
    
    return isValid;
}

// Fungsi untuk edit mahasiswa
async function editMahasiswa(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/mahasiswa/${id}`);
        const mahasiswa = await response.json();
        
        if (!response.ok) {
            throw new Error(mahasiswa.message || 'Gagal memuat data');
        }
        
        // Isi form dengan data mahasiswa
        document.getElementById('mahasiswa-id').value = mahasiswa.id;
        document.getElementById('nama').value = mahasiswa.nama;
        document.getElementById('nim').value = mahasiswa.nim;
        document.getElementById('jurusan').value = mahasiswa.jurusan;
        document.getElementById('prodi').value = mahasiswa.prodi;
        
        // Ubah mode form ke edit
        isEditing = true;
        formTitle.textContent = 'Edit Data Mahasiswa';
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Data';
        cancelBtn.style.display = 'inline-flex';
        
        // Scroll ke form
        form.scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Fungsi untuk menampilkan modal konfirmasi hapus
function showDeleteModal(id, nama) {
    mahasiswaToDelete = id;
    document.getElementById('delete-details').textContent = `Nama: ${nama}`;
    deleteModal.style.display = 'block';
}

// Fungsi untuk konfirmasi hapus
async function confirmDelete() {
    if (!mahasiswaToDelete) return;
    
    try {
        showLoading(true);
        
        const response = await fetch(`${API_BASE_URL}/mahasiswa/${mahasiswaToDelete}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'Gagal menghapus data');
        }
        
        showToast('Data mahasiswa berhasil dihapus', 'success');
        closeModal();
        loadMahasiswa(currentPage, currentSearch);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        showLoading(false);
        mahasiswaToDelete = null;
    }
}

// Fungsi untuk menutup modal
function closeModal() {
    deleteModal.style.display = 'none';
    mahasiswaToDelete = null;
}

// Fungsi untuk mereset form
function resetForm() {
    form.reset();
    document.getElementById('mahasiswa-id').value = '';
    
    // Reset mode form
    isEditing = false;
    formTitle.textContent = 'Tambah Data Mahasiswa';
    submitBtn.innerHTML = '<i class="fas fa-plus"></i> Tambah Data';
    cancelBtn.style.display = 'none';
    
    // Reset error messages
    document.querySelectorAll('.error-message').forEach(el => {
        el.textContent = '';
    });
}

// Fungsi untuk menampilkan toast notification
function showToast(message, type = 'info') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Fungsi untuk menampilkan/menyembunyikan loading state
function showLoading(show) {
    if (show) {
        document.body.classList.add('loading');
    } else {
        document.body.classList.remove('loading');
    }
}

// Fungsi untuk update info tabel
function updateTableInfo(pagination) {
    const { currentPage, itemsPerPage, totalItems } = pagination;
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, totalItems);
    
    document.getElementById('table-info').textContent = 
        `Menampilkan ${start}-${end} dari ${totalItems} data`;
}

// Fungsi untuk escape HTML (mencegah XSS)
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}