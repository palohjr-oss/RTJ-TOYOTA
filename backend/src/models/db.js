import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { put as blobPut, get as blobGet } from '@vercel/blob';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!process.env.SUPABASE_URL) {
  dotenv.config({ path: path.join(__dirname, '../.env') });
}
if (!process.env.SUPABASE_URL) {
  dotenv.config({ path: path.join(__dirname, '../../.env') });
}
const DATA_DIR = path.join(__dirname, '../../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Ensure data dir exists safely (avoid crash on read-only environments like Vercel)
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (e) {
  // Read-only filesystem fallback
}

// Check Supabase config
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;
const isSupabaseEnabled = Boolean(supabaseUrl && supabaseKey && supabaseUrl.startsWith('http'));

let supabase = null;
if (isSupabaseEnabled) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('[Database] Supabase client initialized:', supabaseUrl);

    // Initial background sync from Supabase to local store
    supabase.from('rtj').select('*').order('tanggal_service', { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data) && data.length > 0) {
          const store = loadStore();
          store.rtj = data;
          saveStore(store);
          console.log(`[Database] Initial sync: loaded ${data.length} records from Supabase into local cache.`);
        }
      })
      .catch(err => {
        console.warn('[Database] Initial Supabase sync skipped:', err.message);
      });
  } catch (err) {
    console.warn('[Database] Failed to init Supabase client, falling back to local persistent store.', err.message);
  }
} else {
  console.log('[Database] Running with Local Persistent Store (Supabase offline/standalone mode).');
}

// Initial Users
const initialUsers = [
  {
    id: 'u-1',
    username: 'HENDRI',
    password_hash: bcrypt.hashSync('BISMILLAH', 10),
    nama: 'Hendri (Kepala Bengkel / Admin)',
    role: 'Admin',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-2',
    username: 'DEBBY',
    password_hash: bcrypt.hashSync('1', 10),
    nama: 'Debby (Front Officer / CR)',
    role: 'FO',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-3',
    username: 'SUGIANTO',
    password_hash: bcrypt.hashSync('123456', 10),
    nama: 'Sugianto (Service Advisor)',
    role: 'SA',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-4',
    username: 'RUDI',
    password_hash: bcrypt.hashSync('123456', 10),
    nama: 'Rudi (Service Advisor)',
    role: 'SA',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-5',
    username: 'RONY',
    password_hash: bcrypt.hashSync('123456', 10),
    nama: 'Rony (Service Advisor)',
    role: 'SA',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-6',
    username: 'WAYAN',
    password_hash: bcrypt.hashSync('123456', 10),
    nama: 'Wayan (Service Advisor)',
    role: 'SA',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  },
  {
    id: 'u-7',
    username: 'FAJAR',
    password_hash: bcrypt.hashSync('123456', 10),
    nama: 'Fajar (Service Advisor)',
    role: 'SA',
    avatar_url: null,
    created_at: new Date('2026-01-01').toISOString(),
  }
];

// Exact Real RTJ Data from Wira Toyota Banjarmasin Sheet
const initialRTJ = [
  {
    id: 'rtj-1',
    no_urut: 1,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-01',
    no_wo: 'WO/2026/08/001',
    no_polisi: 'DA1871BM',
    nama_customer: 'WAHYUNI',
    no_hp: '',
    model: 'CALYA',
    service: 'SBE 30.000 KM (T-CARE LITE +) GT OIL M/F (TMO 10W30)',
    sa: 'SUGIANTO',
    fo: 'Sapruddin',
    teknisi: 'Mohamad',
    km_service: 30000,
    tanggal_rtj: '2026-08-04',
    batas_periode_rtj: '2026-08-11',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN AFTER SERVICE',
    keterangan: 'BOOKING 06 AGUSTUS',
    created_at: '2026-08-01T08:00:00.000Z',
    updated_at: '2026-08-04T10:00:00.000Z'
  },
  {
    id: 'rtj-2',
    no_urut: 2,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-03',
    no_wo: 'WO/2026/08/002',
    no_polisi: 'DA1300JU',
    nama_customer: 'TIENDRAWANI TANGAMUS',
    no_hp: '',
    model: 'NEW VELOZ',
    service: 'SBE 70.000 KM GT OLI M/F (5W30) REM KADANG BUNYI BUNYI KLUTUK2 BAGIAN BAWAH SAAT JLN KASAR',
    sa: 'SUGIANTO',
    fo: 'Muhammad',
    teknisi: 'FIRMAN A',
    km_service: 70000,
    tanggal_rtj: '2026-08-06',
    batas_periode_rtj: '2026-08-13',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: AFTERSERVICE',
    keterangan: 'BOOKING 4 AGUSTUS',
    created_at: '2026-08-03T09:00:00.000Z',
    updated_at: '2026-08-06T11:00:00.000Z'
  },
  {
    id: 'rtj-3',
    no_urut: 3,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-04',
    no_wo: 'WO/2026/08/003',
    no_polisi: 'DA1094ZAK',
    nama_customer: 'FAHRI DWI PRADITYA',
    no_hp: '',
    model: 'AVANZA DUAL VVTI',
    service: 'SBE 50.000 KM (TCARE) FULLSYNTETYC',
    sa: 'SP BATUBARA',
    fo: 'Joko prasetyo',
    teknisi: 'Muhamad',
    km_service: 50000,
    tanggal_rtj: '2026-08-07',
    batas_periode_rtj: '2026-08-14',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: UNTUK KENDARAAN SUDAH PRIMA',
    keterangan: 'BOOKING 10 AGUSTUS',
    created_at: '2026-08-04T08:30:00.000Z',
    updated_at: '2026-08-07T09:15:00.000Z'
  },
  {
    id: 'rtj-4',
    no_urut: 4,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-04',
    no_wo: 'WO/2026/08/004',
    no_polisi: 'DA1572TMC',
    nama_customer: 'AGUS SUTRISNO',
    no_hp: '',
    model: 'INNOVA REBORN GASOLINE',
    service: 'GR ANALISA KELUHAN REM TANGAN SAAT TANJKAN TIDAK',
    sa: 'RUDI',
    fo: 'Muhammad',
    teknisi: 'Fauzi',
    km_service: 45000,
    tanggal_rtj: '2026-08-07',
    batas_periode_rtj: '2026-08-14',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: MASIH ADA KELUHAN REM TANGAN',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-04T10:00:00.000Z',
    updated_at: '2026-08-07T14:20:00.000Z'
  },
  {
    id: 'rtj-5',
    no_urut: 5,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-05',
    no_wo: 'WO/2026/08/005',
    no_polisi: 'DA8650ZS',
    nama_customer: 'ARDIANSYAH',
    no_hp: '',
    model: 'HILUX D CABIN',
    service: 'SBE 30.000KM T-CARE',
    sa: 'SP BATUBARA',
    fo: 'Joko prasetyo',
    teknisi: 'AHMAD D',
    km_service: 30000,
    tanggal_rtj: '2026-08-08',
    batas_periode_rtj: '2026-08-15',
    status_rtj: 'Completed',
    detail_kendala: 'Keluhan: after-service unit prima',
    keterangan: 'BOOKING 10 AGUSTUS',
    created_at: '2026-08-05T11:00:00.000Z',
    updated_at: '2026-08-08T13:00:00.000Z'
  },
  {
    id: 'rtj-6',
    no_urut: 6,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-06',
    no_wo: 'WO/2026/08/006',
    no_polisi: 'DA1049JX',
    nama_customer: 'ANDI PAMUNGKAS WIDIARSIH',
    no_hp: '',
    model: 'INNOVA ZENIX',
    service: 'SBE 50.000KM T-CARE GANTI OLI MESIN + F OLI (TMO 5W) KELUHAN : 1. MESIN NGELITIK SAAT AKSELERASI 2. COLOKAN USB DEPAN DAN BELAKANG MASUK KEDALAM',
    sa: 'RONY',
    fo: 'Sapruddin',
    teknisi: 'AWALUDIN',
    km_service: 50000,
    tanggal_rtj: '2026-08-10',
    batas_periode_rtj: '2026-08-17',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: AFTER SERVICE COLOKAN USB',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-06T13:00:00.000Z',
    updated_at: '2026-08-10T10:30:00.000Z'
  },
  {
    id: 'rtj-7',
    no_urut: 7,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-06',
    no_wo: 'WO/2026/08/007',
    no_polisi: 'DA1307NE',
    nama_customer: 'FRISTANGGA',
    no_hp: '',
    model: 'NEW AGYA',
    service: 'SBE 20.000 KM T-CARE LITE+ GT OLI M/F ( TMO 10W30)',
    sa: 'SUGIANTO',
    fo: 'Sapruddin',
    teknisi: 'Lendi bagus',
    km_service: 20000,
    tanggal_rtj: '2026-08-10',
    batas_periode_rtj: '2026-08-17',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: MASIH ADA BUNYI HALUS',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-06T14:30:00.000Z',
    updated_at: '2026-08-10T11:00:00.000Z'
  },
  {
    id: 'rtj-8',
    no_urut: 8,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-10',
    no_wo: 'WO/2026/08/008',
    no_polisi: 'B9023JBA',
    nama_customer: 'NIZAM, HJ AHMAD SAUKANI',
    no_hp: '',
    model: 'HILUX DIESEL',
    service: 'SAAT DI GAS KDANG ASAP HITAM PEKAT',
    sa: 'RUDI',
    fo: 'Fahrurrazi',
    teknisi: 'Budi Hariyanto',
    km_service: 60000,
    tanggal_rtj: '2026-08-13',
    batas_periode_rtj: '2026-08-20',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: UNTUK KENDARAAN BERSIH',
    keterangan: 'BOOKING 08 AGUSTUS',
    created_at: '2026-08-10T09:00:00.000Z',
    updated_at: '2026-08-13T10:00:00.000Z'
  },
  {
    id: 'rtj-9',
    no_urut: 9,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-11',
    no_wo: 'WO/2026/08/009',
    no_polisi: 'DA1129LS',
    nama_customer: 'IMAN LASIMAN',
    no_hp: '',
    model: 'NEW VELOZ',
    service: 'SBE 50.000KM T-CARE GANTI OLI MESIN + F OLI (TMO 10W)',
    sa: 'RONY',
    fo: 'Muhammad',
    teknisi: 'Ramana',
    km_service: 50000,
    tanggal_rtj: '2026-08-14',
    batas_periode_rtj: '2026-08-21',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: STEER TIDAK LURUS (SUDAH SPOORING)',
    keterangan: 'BOOKING 12 AGUSTUS',
    created_at: '2026-08-11T10:00:00.000Z',
    updated_at: '2026-08-14T11:30:00.000Z'
  },
  {
    id: 'rtj-10',
    no_urut: 10,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-13',
    no_wo: 'WO/2026/08/010',
    no_polisi: 'DA1390BC',
    nama_customer: 'MUHAMMAD APDHAL',
    no_hp: '',
    model: 'AVANZA DUAL VVTI',
    service: 'SERVICE BERKALA 110.000 KM GANTI OLI L/F (TMO)',
    sa: 'FAJAR',
    fo: 'Muhammad',
    teknisi: 'Fauzi',
    km_service: 110000,
    tanggal_rtj: '2026-08-18',
    batas_periode_rtj: '2026-08-25',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: KOPLUNGNYA KERAS (SUDAH ADJUST)',
    keterangan: 'BOOKING 20 AGUSTUS',
    created_at: '2026-08-13T11:00:00.000Z',
    updated_at: '2026-08-18T10:00:00.000Z'
  },
  {
    id: 'rtj-11',
    no_urut: 11,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-14',
    no_wo: 'WO/2026/08/011',
    no_polisi: 'DA1416ZAL',
    nama_customer: 'RAHMADI',
    no_hp: '',
    model: 'CALYA',
    service: 'SBE 30.000 KM DI REM BUNYI GREK2',
    sa: 'SP BATUBARA',
    fo: 'Joko prasetyo',
    teknisi: '-',
    km_service: 30000,
    tanggal_rtj: '2026-08-19',
    batas_periode_rtj: '2026-08-26',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: AFTER SERVICE',
    keterangan: 'BOOKING 20 AGUSTUS',
    created_at: '2026-08-14T09:30:00.000Z',
    updated_at: '2026-08-19T14:00:00.000Z'
  },
  {
    id: 'rtj-12',
    no_urut: 12,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-15',
    no_wo: 'WO/2026/08/012',
    no_polisi: 'DA1642WJ',
    nama_customer: 'SISWONDO',
    no_hp: '',
    model: 'RUSH',
    service: 'SBE 100.000 KM GT OIL LENGKAP + FILTER (TMO FULL)',
    sa: 'WAYAN',
    fo: 'Muhammad',
    teknisi: 'Richard Ts',
    km_service: 100000,
    tanggal_rtj: '2026-08-19',
    batas_periode_rtj: '2026-08-26',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: UNTUK KARET WIPER',
    keterangan: 'BELUM ADA WAKTU',
    created_at: '2026-08-15T13:00:00.000Z',
    updated_at: '2026-08-19T15:00:00.000Z'
  },
  {
    id: 'rtj-13',
    no_urut: 13,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-18',
    no_wo: 'WO/2026/08/013',
    no_polisi: 'DA1617CU',
    nama_customer: 'M SULAIMAN ,SE',
    no_hp: '',
    model: 'RUSH NEW',
    service: 'SBE 80.000 KM GT OIL MESIN + FILTER + GARDAN',
    sa: 'WAYAN',
    fo: 'Sapruddin',
    teknisi: 'DAVA',
    km_service: 80000,
    tanggal_rtj: '2026-08-20',
    batas_periode_rtj: '2026-08-27',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: AFTER SERVICE',
    keterangan: 'BOOKING 27 AGUSTUS',
    created_at: '2026-08-18T10:00:00.000Z',
    updated_at: '2026-08-20T11:00:00.000Z'
  },
  {
    id: 'rtj-14',
    no_urut: 14,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-19',
    no_wo: 'WO/2026/08/014',
    no_polisi: 'DA1520JX',
    nama_customer: 'TREES MELIYAWATI',
    no_hp: '082354188814',
    model: 'NEW AGYA',
    service: 'SBE 60.000 KM T-CARE LITE+ (IBU HANA) GANTI OLI MESIN + F OLI (TMO LITE 3.5L) RESET NOTIF SERVICE HEAD UNIT',
    sa: 'RONY',
    fo: 'Sapruddin',
    teknisi: 'DAVA',
    km_service: 60000,
    tanggal_rtj: '2026-08-21',
    batas_periode_rtj: '2026-08-28',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: AFTER SERVICE NOTIF',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-19T14:00:00.000Z',
    updated_at: '2026-08-21T10:00:00.000Z'
  },
  {
    id: 'rtj-15',
    no_urut: 15,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-19',
    no_wo: 'WO/2026/08/015',
    no_polisi: 'DA1187LS',
    nama_customer: 'ARKANI',
    no_hp: '',
    model: 'RUSH NEW',
    service: 'SBE 30.000 KM TCARE GT OLI M/F (TMO 10W30) ANALISA KELUHAN..... - CENTRAL LOCK',
    sa: 'SUGIANTO',
    fo: 'Sapruddin',
    teknisi: 'AWALUDIN',
    km_service: 30000,
    tanggal_rtj: '2026-08-21',
    batas_periode_rtj: '2026-08-28',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: AFTER SERVICE',
    keterangan: 'BOOKING DI PLH 24 AGUSTUS',
    created_at: '2026-08-19T15:00:00.000Z',
    updated_at: '2026-08-21T12:00:00.000Z'
  },
  {
    id: 'rtj-16',
    no_urut: 16,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-20',
    no_wo: 'WO/2026/08/016',
    no_polisi: 'B1726YN',
    nama_customer: 'WILDANI NUGRAHA',
    no_hp: '',
    model: 'ALPHARD NON TAM',
    service: 'DISFUNGSI, ...INDIKATOR ENGINE MENYALA',
    sa: 'SUGIANTO',
    fo: 'Muhammad',
    teknisi: 'Budi Hariyanto',
    km_service: 85000,
    tanggal_rtj: '2026-08-21',
    batas_periode_rtj: '2026-08-28',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: UNTUK BAGIAN SENSOR',
    keterangan: 'BOOKING 21 AGUSTUS',
    created_at: '2026-08-20T08:30:00.000Z',
    updated_at: '2026-08-21T09:00:00.000Z'
  },
  {
    id: 'rtj-17',
    no_urut: 17,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-22',
    no_wo: 'WO/2026/08/017',
    no_polisi: 'B1144KOJ',
    nama_customer: 'LEONARDO DAVID YULIANDY JOHANNES',
    no_hp: '',
    model: 'AVANZA VVTI',
    service: 'CEK KAKI KAKI SAAT AWAL HIDUP PAGI AC DI ON AD BUNYI SEK SEK CHIIIT BALANCE SPOORING',
    sa: 'FAJAR',
    fo: 'Muhammad',
    teknisi: 'Syarif Hidayat',
    km_service: 95000,
    tanggal_rtj: '2026-08-27',
    batas_periode_rtj: '2026-09-03',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: BUNYI MUNCUL DI PAGI HARI',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-22T10:00:00.000Z',
    updated_at: '2026-08-27T10:00:00.000Z'
  },
  {
    id: 'rtj-18',
    no_urut: 18,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-22',
    no_wo: 'WO/2026/08/018',
    no_polisi: 'B1050DKS',
    nama_customer: 'MUHAMMAD SYAIFU YOSREZA',
    no_hp: '',
    model: 'RUSH NEW',
    service: 'SBE 70.000KM GT OIL MESIN + FILTER (TMO SEMI)',
    sa: 'WAYAN',
    fo: 'Muhammad',
    teknisi: 'FIRMAN A',
    km_service: 70000,
    tanggal_rtj: '2026-08-27',
    batas_periode_rtj: '2026-09-03',
    status_rtj: 'Pending',
    detail_kendala: 'KELUHAN: AFTER SERVICE',
    keterangan: 'BELUM TERKONFIRMASI',
    created_at: '2026-08-22T11:30:00.000Z',
    updated_at: '2026-08-27T11:00:00.000Z'
  },
  {
    id: 'rtj-19',
    no_urut: 19,
    kategori_q: 'Q4',
    tanggal_service: '2026-08-04',
    no_wo: 'WO/2026/08/019',
    no_polisi: 'DA1514GK',
    nama_customer: 'TRI WAHYUDI',
    no_hp: '',
    model: 'AVANZA NEW',
    service: 'SBE 100.000 KM (CP) OLI MESIN TMO 10W-30 + FILTER OLI + SBE 180.000 KM',
    sa: 'SP BATUBARA',
    fo: 'Joko prasetyo',
    teknisi: 'M Zeinel F',
    km_service: 100000,
    tanggal_rtj: '2026-08-07',
    batas_periode_rtj: '2026-08-14',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN UNTUK KANTOR',
    keterangan: 'KELUHAN FASILITAS',
    created_at: '2026-08-04T13:00:00.000Z',
    updated_at: '2026-08-07T16:00:00.000Z'
  },
  {
    id: 'rtj-20',
    no_urut: 20,
    kategori_q: 'Q5',
    tanggal_service: '2026-08-08',
    no_wo: 'WO/2026/08/020',
    no_polisi: 'DA1360AW',
    nama_customer: 'TRI SETIAWAN',
    no_hp: '',
    model: 'RUSH',
    service: 'GT OLI M/F + FLUSH ( TMO 10W30) SBE 70.000 KM',
    sa: 'SUGIANTO',
    fo: 'Sapruddin',
    teknisi: 'AWALUDIN',
    km_service: 70000,
    tanggal_rtj: '2026-08-12',
    batas_periode_rtj: '2026-08-19',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: BAGIAN ATAS',
    keterangan: 'KELUHAN KEBERSIHAN',
    created_at: '2026-08-08T10:00:00.000Z',
    updated_at: '2026-08-12T14:00:00.000Z'
  },
  {
    id: 'rtj-21',
    no_urut: 21,
    kategori_q: 'Q4',
    tanggal_service: '2026-08-11',
    no_wo: 'WO/2026/08/021',
    no_polisi: 'KH1266BK',
    nama_customer: 'MARSENI',
    no_hp: '',
    model: 'NEW VELOZ',
    service: 'GT OIL MESIN + FILTER (TMO FULL SYN 5W30) ADA BUNYI DECIT SAAT MUNDUR',
    sa: 'WAYAN',
    fo: 'Sapruddin',
    teknisi: 'AWALUDIN',
    km_service: 40000,
    tanggal_rtj: '2026-08-14',
    batas_periode_rtj: '2026-08-21',
    status_rtj: 'Completed',
    detail_kendala: 'SARAN: TIM BOOKING SERVICE',
    keterangan: 'KELUHAN LAYANAN',
    created_at: '2026-08-11T14:00:00.000Z',
    updated_at: '2026-08-14T16:00:00.000Z'
  },
  {
    id: 'rtj-22',
    no_urut: 22,
    kategori_q: 'Q3',
    tanggal_service: '2026-08-15',
    no_wo: 'WO/2026/08/022',
    no_polisi: 'DA1789TK',
    nama_customer: 'SAPTIADI',
    no_hp: '',
    model: 'AVANZA VVTI',
    service: 'SBE 130.000 KM GT OLI MESIN+FILTER (TMO)',
    sa: 'RUDI',
    fo: 'Muhammad',
    teknisi: 'FIRMAN A',
    km_service: 130000,
    tanggal_rtj: '2026-08-19',
    batas_periode_rtj: '2026-08-26',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: ADA KETERLAMBATAN',
    keterangan: 'KELUHAN KETERLAMBATAN',
    created_at: '2026-08-15T09:00:00.000Z',
    updated_at: '2026-08-19T10:00:00.000Z'
  },
  {
    id: 'rtj-23',
    no_urut: 23,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-20',
    no_wo: 'WO/2026/08/023',
    no_polisi: 'DA1111YSA',
    nama_customer: 'ENDAH PRIHATIN',
    no_hp: '',
    model: 'INNOVA ZENIX',
    service: 'SERVICE BERKALA 20.000 KM GANTI OLI M/F (TMO)',
    sa: 'FAJAR',
    fo: 'Muhammad',
    teknisi: '-',
    km_service: 20000,
    tanggal_rtj: '2026-08-24',
    batas_periode_rtj: '2026-08-31',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: TARIKAN MESIN SEDIKIT BERAT',
    keterangan: 'BOOKING 2 SEPTEMBER',
    created_at: '2026-08-20T10:00:00.000Z',
    updated_at: '2026-08-24T11:00:00.000Z'
  },
  {
    id: 'rtj-24',
    no_urut: 24,
    kategori_q: 'Q4',
    tanggal_service: '2026-08-22',
    no_wo: 'WO/2026/08/024',
    no_polisi: 'DA1121HP',
    nama_customer: 'ALUS SALIM',
    no_hp: '',
    model: 'RAIZE',
    service: 'SBE 60.000KM T-CARE GT OLI M/F (TMO 5W30)',
    sa: 'SUGIANTO',
    fo: 'Sapruddin',
    teknisi: 'DAVA',
    km_service: 60000,
    tanggal_rtj: '2026-08-28',
    batas_periode_rtj: '2026-09-04',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: TERJADI MISSKOMUNIKASI',
    keterangan: 'KELUHAN: KURANG PUAS',
    created_at: '2026-08-22T13:00:00.000Z',
    updated_at: '2026-08-28T10:00:00.000Z'
  },
  {
    id: 'rtj-25',
    no_urut: 26,
    kategori_q: 'Q1',
    tanggal_service: '2026-08-27',
    no_wo: 'WO/2026/08/026',
    no_polisi: 'L1833PI',
    nama_customer: 'CARINA ZIVA NYOSAPUTRA',
    no_hp: '',
    model: 'AGYA',
    service: 'SBE 110.000 KM GT OLI M/F (TMO 10W30) CHEK UNDER BODY..... CHEK DRIVE SHAFT',
    sa: 'SUGIANTO',
    fo: 'Muhammad',
    teknisi: 'Ramana',
    km_service: 110000,
    tanggal_rtj: '2026-08-31',
    batas_periode_rtj: '2026-09-07',
    status_rtj: 'Completed',
    detail_kendala: 'KELUHAN: SETIAP PENGECEKAN TELITI',
    keterangan: 'BOOKING TANGGAL 31',
    created_at: '2026-08-27T10:00:00.000Z',
    updated_at: '2026-08-31T11:00:00.000Z'
  }
];

const initialHistory = [
  {
    id: 'h-1',
    rtj_id: 'rtj-1',
    status_lama: 'Scheduled',
    status_baru: 'Completed',
    keterangan: 'Customer sudah booking service 06 Agustus.',
    updated_by_id: 'u-2',
    updated_by_name: 'Debby',
    created_at: '2026-08-04T10:00:00.000Z'
  },
  {
    id: 'h-2',
    rtj_id: 'rtj-4',
    status_lama: 'Scheduled',
    status_baru: 'Pending',
    keterangan: 'Belum terkonfirmasi oleh customer.',
    updated_by_id: 'u-2',
    updated_by_name: 'Debby',
    created_at: '2026-08-07T14:20:00.000Z'
  }
];

// In-memory cache for serverless environments with read-only file systems
let inMemoryStore = null;

// Helper to load store
function loadStore() {
  if (inMemoryStore) {
    return inMemoryStore;
  }

  const defaultData = {
    users: initialUsers,
    rtj: initialRTJ,
    history: initialHistory,
    notifications: [],
    rtj_initialized: true
  };

  let raw = null;
  if (fs.existsSync(STORE_PATH)) {
    try {
      raw = fs.readFileSync(STORE_PATH, 'utf-8');
    } catch (e) {}
  }

  if (!raw) {
    const tmpPath = path.join(os.tmpdir(), 'rtj_store.json');
    if (fs.existsSync(tmpPath)) {
      try {
        raw = fs.readFileSync(tmpPath, 'utf-8');
      } catch (e) {}
    }
  }

  if (!raw) {
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(defaultData, null, 2), 'utf-8');
    } catch (e) {
      try {
        const tmpPath = path.join(os.tmpdir(), 'rtj_store.json');
        fs.writeFileSync(tmpPath, JSON.stringify(defaultData, null, 2), 'utf-8');
      } catch (err) {}
    }
    inMemoryStore = defaultData;
    return defaultData;
  }

  try {
    const parsed = JSON.parse(raw);

    let updated = false;

    // Ensure required accounts exist
    const hendri = parsed.users?.find(u => u.username.toUpperCase() === 'HENDRI');
    if (!hendri) {
      parsed.users.push(initialUsers[0]);
      updated = true;
    } else if (!bcrypt.compareSync('BISMILLAH', hendri.password_hash)) {
      hendri.password_hash = bcrypt.hashSync('BISMILLAH', 10);
      updated = true;
    }

    const debby = parsed.users?.find(u => u.username.toUpperCase() === 'DEBBY');
    if (!debby) {
      parsed.users.push(initialUsers[1]);
      updated = true;
    } else if (!bcrypt.compareSync('1', debby.password_hash)) {
      debby.password_hash = bcrypt.hashSync('1', 10);
      updated = true;
    }

    // Seed initial RTJ data hanya jika store belum pernah diinisialisasi
    if (!parsed.rtj_initialized) {
      parsed.rtj = parsed.rtj || initialRTJ;
      parsed.history = parsed.history || initialHistory;
      parsed.rtj_initialized = true;
      updated = true;
    }

    if (!parsed.notifications || !Array.isArray(parsed.notifications)) {
      parsed.notifications = [];
      updated = true;
    }

    if (updated) {
      saveStore(parsed);
    }

    inMemoryStore = parsed;
    return parsed;
  } catch (err) {
    console.error('[Store] Corrupt store file, re-initializing...', err);
    inMemoryStore = defaultData;
    saveStore(defaultData);
    return defaultData;
  }
}

// Helper to save store safely (never crash on read-only environments like Vercel)
function saveStore(data) {
  inMemoryStore = data;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    try {
      const tmpPath = path.join(os.tmpdir(), 'rtj_store.json');
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      // In-memory fallback is active
    }
  }
}

// ─── Vercel Blob Persistent Store ──────────────────────────────────────────────
const BLOB_STORE_PATH = 'rtj_store.json';
const isBlobEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
let lastBlobSyncAt = 0;
const BLOB_CACHE_TTL_MS = 1500;
let pendingBlobLoad = null;

function normalizeParsedStore(parsed) {
  if (!parsed || typeof parsed !== 'object') return loadStore();
  if (!Array.isArray(parsed.users)) parsed.users = [...initialUsers];
  if (!Array.isArray(parsed.rtj)) parsed.rtj = [];
  if (!Array.isArray(parsed.history)) parsed.history = [];
  if (!Array.isArray(parsed.notifications)) parsed.notifications = [];

  const hendri = parsed.users.find(u => u.username?.toUpperCase() === 'HENDRI');
  if (!hendri) {
    parsed.users.push(initialUsers[0]);
  }
  const debby = parsed.users.find(u => u.username?.toUpperCase() === 'DEBBY');
  if (!debby) {
    parsed.users.push(initialUsers[1]);
  }
  if (!parsed.rtj_initialized) {
    parsed.rtj_initialized = true;
  }
  return parsed;
}

async function ensureStoreLoaded(force = false) {
  if (!isBlobEnabled) {
    return loadStore();
  }

  if (!force && inMemoryStore && (Date.now() - lastBlobSyncAt < BLOB_CACHE_TTL_MS)) {
    return inMemoryStore;
  }

  if (!force && pendingBlobLoad) {
    return pendingBlobLoad;
  }

  const fetchFromBlob = async () => {
    try {
      const result = await blobGet(BLOB_STORE_PATH, { access: 'private' });
      if (result && result.stream) {
        const text = await new Response(result.stream).text();
        const parsed = normalizeParsedStore(JSON.parse(text));
        saveStore(parsed);
        lastBlobSyncAt = Date.now();
        return parsed;
      }
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (err?.name === 'BlobNotFoundError' || msg.includes('not found') || msg.includes('404')) {
        const local = loadStore();
        await saveStoreAsync(local);
        return local;
      }
      console.warn('[Blob] Failed to load rtj_store.json, using local cache:', err.message);
    }
    return loadStore();
  };

  pendingBlobLoad = fetchFromBlob().finally(() => {
    pendingBlobLoad = null;
  });
  return pendingBlobLoad;
}

async function saveStoreAsync(data) {
  saveStore(data);
  if (!isBlobEnabled) return;

  try {
    await blobPut(BLOB_STORE_PATH, JSON.stringify(data), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json'
    });
    lastBlobSyncAt = Date.now();
  } catch (err) {
    console.error('[Blob] Failed to persist rtj_store.json:', err.message);
    throw err;
  }
}

function sanitizeRTJForSupabase(item, fallbackRecord = {}) {
  const allowedCols = [
    'id', 'no_urut', 'kategori_q', 'tanggal_service', 'no_wo', 'no_polisi',
    'nama_customer', 'no_hp', 'model', 'service', 'sa', 'fo',
    'teknisi', 'km_service', 'tanggal_rtj', 'batas_periode_rtj',
    'status_rtj', 'detail_kendala', 'keterangan', 'created_at', 'updated_at',
    'cabang', 'score', 'rekomendasi', 'tanggal_fu_1', 'jam_fu_1',
    'tanggal_fu_2', 'jam_fu_2', 'hasil_idi', 'improvement', 'recovery_steps'
  ];

  const dateCols = ['tanggal_service', 'batas_periode_rtj', 'tanggal_fu_1', 'tanggal_fu_2'];
  const intCols = ['km_service', 'score', 'no_urut'];

  const clean = {};
  for (const col of allowedCols) {
    if (item[col] === undefined && fallbackRecord[col] === undefined) continue;
    let val = item[col] !== undefined ? item[col] : fallbackRecord[col];

    if (col === 'tanggal_rtj') {
      if (!val || typeof val !== 'string' || val.trim() === '' || val === '-') {
        val = item.tanggal_fu_1 || item.tanggal_service || fallbackRecord.tanggal_rtj || fallbackRecord.tanggal_service || new Date().toISOString().split('T')[0];
      }
      val = String(val).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        const d = new Date(val);
        val = !isNaN(d.getTime()) ? d.toISOString().split('T')[0] : (fallbackRecord.tanggal_service || new Date().toISOString().split('T')[0]);
      }
    } else if (dateCols.includes(col)) {
      if (!val || typeof val !== 'string' || val.trim() === '' || val === '-') {
        val = null;
      } else {
        val = val.trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
          const d = new Date(val);
          val = !isNaN(d.getTime()) ? d.toISOString().split('T')[0] : null;
        }
      }
    } else if (intCols.includes(col)) {
      if (val === '' || val === null || val === undefined || val === '-') {
        val = col === 'no_urut' ? (fallbackRecord.no_urut || 1) : null;
      } else {
        const num = parseInt(val, 10);
        val = isNaN(num) ? null : num;
      }
    } else if (col === 'rekomendasi') {
      if (val === 'Tidak') {
        val = 'Tidak';
      } else {
        val = null;
      }
    } else if (col === 'recovery_steps') {
      if (typeof val === 'string') {
        try { val = JSON.parse(val); } catch (e) { val = {}; }
      } else if (!val || typeof val !== 'object') {
        val = {};
      }
    } else if (typeof val === 'string') {
      val = val.trim();
    }

    clean[col] = val;
  }
  return clean;
}

export const db = {
  isSupabase: Boolean(supabase),
  supabaseClient: supabase,

  // User methods
  async findUserByUsername(username) {
    const cleanUsername = username ? username.trim().toUpperCase() : '';
    if (supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .ilike('username', cleanUsername)
        .maybeSingle();
      if (!error && data) return data;
    }
    const store = await ensureStoreLoaded();
    return store.users.find(u => u.username.toUpperCase() === cleanUsername) || null;
  },

  async findUserById(id) {
    if (supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!error && data) return data;
    }
    const store = await ensureStoreLoaded();
    return store.users.find(u => u.id === id) || null;
  },

  async getAllUsers() {
    if (supabase) {
      const { data, error } = await supabase.from('users').select('id, username, nama, role, created_at');
      if (!error && data) return data;
    }
    const store = await ensureStoreLoaded();
    return store.users.map(({ password_hash, ...rest }) => rest);
  },

  async createUser(userData) {
    const newUser = {
      id: uuidv4(),
      username: userData.username.trim().toUpperCase(),
      password_hash: bcrypt.hashSync(userData.password, 10),
      nama: userData.nama,
      role: userData.role || 'FO',
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (supabase) {
      const { data, error } = await supabase.from('users').insert([newUser]).select().single();
      if (!error && data) return data;
    }

    const store = await ensureStoreLoaded(true);
    store.users.push(newUser);
    await saveStoreAsync(store);
    const { password_hash, ...safeUser } = newUser;
    return safeUser;
  },

  async updateUser(id, updateData) {
    const store = await ensureStoreLoaded(true);
    const index = store.users.findIndex(u => u.id === id);
    if (index === -1) return null;

    if (updateData.nama) store.users[index].nama = updateData.nama;
    if (updateData.role) store.users[index].role = updateData.role;
    if (updateData.password) {
      store.users[index].password_hash = bcrypt.hashSync(updateData.password, 10);
    }
    store.users[index].updated_at = new Date().toISOString();
    await saveStoreAsync(store);

    if (supabase) {
      const updatePayload = { ...updateData };
      if (updatePayload.password) {
        updatePayload.password_hash = bcrypt.hashSync(updatePayload.password, 10);
        delete updatePayload.password;
      }
      await supabase.from('users').update(updatePayload).eq('id', id);
    }

    const { password_hash, ...safeUser } = store.users[index];
    return safeUser;
  },

  async deleteUser(id) {
    const store = await ensureStoreLoaded(true);
    const beforeCount = store.users.length;
    store.users = store.users.filter(u => u.id !== id);
    await saveStoreAsync(store);

    if (supabase) {
      await supabase.from('users').delete().eq('id', id);
    }
    return store.users.length < beforeCount;
  },

  // RTJ methods
  async getRTJList({ sa, fo, status, kategori_q, search, periode_mulai, periode_selesai, cabang, page = 1, limit = 10, sort_by = 'tanggal_service', sort_order = 'desc' }) {
    if (supabase) {
      try {
        let query = supabase.from('rtj').select('*', { count: 'exact' });

        if (sa && sa !== 'ALL') query = query.ilike('sa', sa);
        if (fo && fo !== 'ALL') query = query.ilike('fo', fo);
        if (status && status !== 'ALL') query = query.eq('status_rtj', status);
        if (kategori_q && kategori_q !== 'ALL') query = query.eq('kategori_q', kategori_q.toUpperCase());
        if (cabang && cabang !== 'ALL') query = query.eq('cabang', cabang);
        if (periode_mulai) query = query.gte('tanggal_service', periode_mulai);
        if (periode_selesai) query = query.lte('tanggal_service', periode_selesai);

        if (search) {
          const s = search.trim();
          query = query.or(`nama_customer.ilike.%${s}%,no_polisi.ilike.%${s}%,no_wo.ilike.%${s}%,model.ilike.%${s}%,teknisi.ilike.%${s}%,service.ilike.%${s}%,detail_kendala.ilike.%${s}%,keterangan.ilike.%${s}%`);
        }

        const validSortCols = ['tanggal_service', 'no_urut', 'status_rtj', 'kategori_q', 'nama_customer', 'no_polisi', 'tanggal_rtj', 'created_at'];
        const sortCol = validSortCols.includes(sort_by) ? sort_by : 'tanggal_service';
        query = query.order(sortCol, { ascending: sort_order === 'asc' });

        const p = Math.max(1, Number(page) || 1);
        const l = Math.max(1, Number(limit) || 10);
        const offset = (p - 1) * l;
        query = query.range(offset, offset + l - 1);

        const { data, count, error } = await query;
        if (!error && data) {
          return {
            data,
            pagination: {
              page: p,
              limit: l,
              total: count ?? data.length,
              totalPages: Math.ceil((count ?? data.length) / l) || 1
            }
          };
        }
      } catch (err) {
        console.warn('Supabase getRTJList error, falling back to local cache:', err.message);
      }
    }

    const store = await ensureStoreLoaded();
    let records = [...store.rtj];

    // Filter SA
    if (sa && sa !== 'ALL') {
      records = records.filter(r => r.sa && r.sa.toLowerCase() === sa.toLowerCase());
    }

    // Filter FO
    if (fo && fo !== 'ALL') {
      records = records.filter(r => r.fo && r.fo.toLowerCase() === fo.toLowerCase());
    }

    // Filter Status
    if (status && status !== 'ALL') {
      records = records.filter(r => r.status_rtj && r.status_rtj.toLowerCase() === status.toLowerCase());
    }

    // Filter Kategori Q
    if (kategori_q && kategori_q !== 'ALL') {
      records = records.filter(r => r.kategori_q && r.kategori_q.toUpperCase() === kategori_q.toUpperCase());
    }

    // Search query
    if (search) {
      const q = search.toLowerCase().trim();
      records = records.filter(r =>
        (r.nama_customer && r.nama_customer.toLowerCase().includes(q)) ||
        (r.no_polisi && r.no_polisi.toLowerCase().includes(q)) ||
        (r.no_wo && r.no_wo.toLowerCase().includes(q)) ||
        (r.model && r.model.toLowerCase().includes(q)) ||
        (r.teknisi && r.teknisi.toLowerCase().includes(q)) ||
        (r.service && r.service.toLowerCase().includes(q)) ||
        (r.detail_kendala && r.detail_kendala.toLowerCase().includes(q)) ||
        (r.keterangan && r.keterangan.toLowerCase().includes(q))
      );
    }

    // Periode Filter
    if (periode_mulai) {
      records = records.filter(r => r.tanggal_service >= periode_mulai);
    }
    if (periode_selesai) {
      records = records.filter(r => r.tanggal_service <= periode_selesai);
    }

    // Sorting
    records.sort((a, b) => {
      let valA = a[sort_by] ?? '';
      let valB = b[sort_by] ?? '';
      if (typeof valA === 'string') {
        return sort_order === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sort_order === 'asc' ? valA - valB : valB - valA;
    });

    const total = records.length;
    const offset = (Number(page) - 1) * Number(limit);
    const paginated = records.slice(offset, offset + Number(limit));

    return {
      data: paginated,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)) || 1
      }
    };
  },

  async getRTJById(id) {
    if (supabase) {
      try {
        const { data, error } = await supabase.from('rtj').select('*').eq('id', id).maybeSingle();
        if (!error && data) {
          const { data: history } = await supabase.from('rtj_status_history').select('*').eq('rtj_id', id).order('created_at', { ascending: false });
          return { ...data, history: history || [] };
        }
      } catch (err) {
        console.warn('Supabase getRTJById error:', err.message);
      }
    }

    const store = await ensureStoreLoaded();
    const rtj = store.rtj.find(r => r.id === id);
    if (!rtj) return null;

    const history = store.history
      .filter(h => h.rtj_id === id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return { ...rtj, history };
  },

  async createRTJ(data, user) {
    let highestNo = 0;
    if (supabase) {
      try {
        const { data: maxRow } = await supabase.from('rtj').select('no_urut').order('no_urut', { ascending: false }).limit(1).maybeSingle();
        if (maxRow?.no_urut) highestNo = Number(maxRow.no_urut) || 0;
      } catch (e) {}
    }
    const store = await ensureStoreLoaded(true);
    if (store.rtj?.length > 0) {
      highestNo = Math.max(highestNo, ...store.rtj.map(r => r.no_urut || 0));
    }
    const newNo = highestNo + 1;
    const newId = uuidv4();

    const newRTJ = {
      id: newId,
      no_urut: newNo,
      kategori_q: data.kategori_q || 'Q1',
      tanggal_service: data.tanggal_service,
      no_wo: data.no_wo || `WO/${new Date().getFullYear()}/${String(newNo).padStart(5, '0')}`,
      no_polisi: (data.no_polisi || '').toUpperCase().trim(),
      nama_customer: (data.nama_customer || '').trim(),
      no_hp: data.no_hp || '',
      model: data.model || data.unit || 'Toyota',
      service: data.service || '',
      sa: data.sa || 'Service Advisor',
      fo: data.fo || 'Front Officer',
      teknisi: data.teknisi || '-',
      cabang: data.cabang || 'BJM',
      km_service: Number(data.km_service) || 0,
      tanggal_rtj: data.tanggal_rtj || data.tanggal_service,
      batas_periode_rtj: data.batas_periode_rtj || null,
      tanggal_fu_1: data.tanggal_fu_1 || null,
      jam_fu_1: data.jam_fu_1 || null,
      tanggal_fu_2: data.tanggal_fu_2 || null,
      jam_fu_2: data.jam_fu_2 || null,
      status_rtj: data.status_rtj || 'Scheduled',
      detail_kendala: data.detail_kendala || '',
      keterangan: data.keterangan || '',
      hasil_idi: data.hasil_idi || '',
      improvement: data.improvement || '',
      recovery_steps: data.recovery_steps || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    store.rtj.unshift(newRTJ);

    store.history.push({
      id: uuidv4(),
      rtj_id: newId,
      status_lama: null,
      status_baru: newRTJ.status_rtj,
      keterangan: 'Data RTJ dibuat pertama kali',
      updated_by_id: user?.id || null,
      updated_by_name: user?.nama || 'System',
      created_at: new Date().toISOString()
    });

    // Real-time Notification
    store.notifications = store.notifications || [];
    store.notifications.unshift({
      id: uuidv4(),
      type: 'create',
      title: 'Data RTJ Baru Ditambahkan',
      message: `${newRTJ.nama_customer} (${newRTJ.no_polisi}) - ${newRTJ.model} [Kategori: ${newRTJ.kategori_q}]`,
      details: {
        id: newId,
        no_wo: newRTJ.no_wo,
        nama_customer: newRTJ.nama_customer,
        no_polisi: newRTJ.no_polisi,
        kategori_q: newRTJ.kategori_q,
        status_rtj: newRTJ.status_rtj,
      },
      created_by: user?.nama || user?.username || 'System',
      created_at: new Date().toISOString(),
      read_by: user?.id ? [user.id] : []
    });
    if (store.notifications.length > 100) store.notifications.length = 100;

    await saveStoreAsync(store);

    if (supabase) {
      try {
        const payloadToInsert = sanitizeRTJForSupabase(newRTJ);
        const { error: supaErr } = await supabase.from('rtj').insert([payloadToInsert]);
        if (supaErr) {
          console.warn('Supabase sync insert failed, retrying without optional nullable fields:', supaErr.message);
          delete payloadToInsert.rekomendasi;
          delete payloadToInsert.score;
          const { error: retryErr } = await supabase.from('rtj').insert([payloadToInsert]);
          if (retryErr) {
            console.error('Supabase retry insert failed:', retryErr.message);
          }
        }
      } catch (err) {
        console.warn('Supabase sync insert failed:', err.message);
      }
    }

    return newRTJ;
  },

  async updateRTJ(id, data, user) {
    let oldRecord = null;
    if (supabase) {
      try {
        const { data: supaRow } = await supabase.from('rtj').select('*').eq('id', id).maybeSingle();
        if (supaRow) {
          oldRecord = supaRow;
        }
      } catch (err) {
        console.warn('Supabase fetch in updateRTJ failed:', err.message);
      }
    }

    const store = await ensureStoreLoaded(true);
    let index = store.rtj.findIndex(r => r.id === id);
    if (!oldRecord && index !== -1) {
      oldRecord = { ...store.rtj[index] };
    }

    if (!oldRecord) {
      console.warn(`[updateRTJ] Record id ${id} not found.`);
      return null;
    }

    const oldStatus = oldRecord.status_rtj;
    const newStatus = data.status_rtj || oldStatus;

    // Consolidate recovery_steps cleanly
    const recovery_steps = data.recovery_steps || {
      recovery: data.recovery || oldRecord.recovery_steps?.recovery || '',
      step_intern: data.step_intern || oldRecord.recovery_steps?.step_intern || '',
      list_confirm: data.list_confirm || oldRecord.recovery_steps?.list_confirm || '',
      recovery_action: data.recovery_action || oldRecord.recovery_steps?.recovery_action || '',
      tindak_lanjut: data.tindak_lanjut || oldRecord.recovery_steps?.tindak_lanjut || '',
    };

    const updatedRTJ = {
      ...oldRecord,
      ...data,
      recovery_steps,
      id: oldRecord.id,
      no_urut: oldRecord.no_urut,
      no_polisi: data.no_polisi ? data.no_polisi.toUpperCase().trim() : oldRecord.no_polisi,
      model: data.model || data.unit || oldRecord.model,
      updated_at: new Date().toISOString()
    };

    // Remove temporary modal spread properties
    delete updatedRTJ.recovery;
    delete updatedRTJ.step_intern;
    delete updatedRTJ.list_confirm;
    delete updatedRTJ.recovery_action;
    delete updatedRTJ.tindak_lanjut;

    if (index !== -1) {
      store.rtj[index] = updatedRTJ;
    } else {
      store.rtj.unshift(updatedRTJ);
    }

    if (oldStatus !== newStatus || data.catatan_perubahan) {
      store.history.push({
        id: uuidv4(),
        rtj_id: id,
        status_lama: oldStatus,
        status_baru: newStatus,
        keterangan: data.catatan_perubahan || data.keterangan || `Status diubah dari ${oldStatus} menjadi ${newStatus}`,
        updated_by_id: user?.id || null,
        updated_by_name: user?.nama || 'System',
        created_at: new Date().toISOString()
      });
    }

    // Real-time Notification for Update
    let notifTitle = 'Data RTJ Diperbarui';
    let notifType = 'update';
    let notifMsg = `${updatedRTJ.nama_customer} (${updatedRTJ.no_polisi}) diperbarui oleh ${user?.nama || 'Petugas'}`;

    if (data.recovery_step_1 || data.recovery_step_2 || data.recovery_step_3 || data.recovery_step_4 || data.recovery_step_5) {
      notifType = 'recovery';
      notifTitle = 'Progres Recovery Diperbarui';
      notifMsg = `${updatedRTJ.nama_customer} (${updatedRTJ.no_polisi}) - Tahapan Recovery telah diperbarui`;
    } else if (data.hasil_idi || data.improvement) {
      notifType = 'update';
      notifTitle = 'Hasil IDI & Improvement Diperbarui';
      notifMsg = `${updatedRTJ.nama_customer} (${updatedRTJ.no_polisi}) - Hasil IDI / Improvement telah ditambahkan`;
    } else if (oldStatus !== newStatus) {
      notifType = 'update';
      notifTitle = 'Status Follow-Up Diperbarui';
      notifMsg = `${updatedRTJ.nama_customer} (${updatedRTJ.no_polisi}) - Status: ${oldStatus} ➔ ${newStatus}`;
    }

    store.notifications = store.notifications || [];
    store.notifications.unshift({
      id: uuidv4(),
      type: notifType,
      title: notifTitle,
      message: notifMsg,
      details: {
        id: updatedRTJ.id,
        no_wo: updatedRTJ.no_wo,
        nama_customer: updatedRTJ.nama_customer,
        no_polisi: updatedRTJ.no_polisi,
        kategori_q: updatedRTJ.kategori_q,
        status_rtj: updatedRTJ.status_rtj,
      },
      created_by: user?.nama || user?.username || 'System',
      created_at: new Date().toISOString(),
      read_by: user?.id ? [user.id] : []
    });
    if (store.notifications.length > 100) store.notifications.length = 100;

    await saveStoreAsync(store);

    if (supabase) {
      try {
        const payloadToSync = sanitizeRTJForSupabase(updatedRTJ, oldRecord);
        delete payloadToSync.id;
        delete payloadToSync.history;
        delete payloadToSync.created_at;

        const { error: supaErr } = await supabase.from('rtj').update(payloadToSync).eq('id', id);
        if (supaErr) {
          console.warn('[updateRTJ] Supabase update with full sanitized payload warning:', supaErr.message);
          const fallback = { ...payloadToSync };
          delete fallback.rekomendasi;
          delete fallback.score;
          const { error: retryErr } = await supabase.from('rtj').update(fallback).eq('id', id);
          if (retryErr) {
            console.error('[updateRTJ] Supabase fallback update error:', retryErr.message);
          } else {
            console.log('[updateRTJ] Supabase fallback update succeeded for id:', id);
          }
        } else {
          console.log('[updateRTJ] Supabase update succeeded for id:', id);
        }
      } catch (err) {
        console.warn('Supabase sync update failed:', err.message);
      }
    }

    return updatedRTJ;
  },

  async deleteRTJ(id) {
    let target = null;
    let supaDeleted = false;

    if (supabase) {
      try {
        const { data: supaRow } = await supabase.from('rtj').select('*').eq('id', id).maybeSingle();
        if (supaRow) target = supaRow;

        try {
          await supabase.from('rtj_status_history').delete().eq('rtj_id', id);
        } catch (e) {}

        const { error: delErr } = await supabase.from('rtj').delete().eq('id', id);
        if (!delErr) {
          supaDeleted = true;
        } else {
          console.warn('[deleteRTJ] Supabase delete error:', delErr.message);
        }
      } catch (err) {
        console.warn('Supabase sync delete failed:', err.message);
      }
    }

    const store = await ensureStoreLoaded(true);
    const beforeCount = store.rtj.length;
    if (!target) {
      target = store.rtj.find(r => r.id === id);
    }
    store.rtj = store.rtj.filter(r => r.id !== id);
    store.history = store.history.filter(h => h.rtj_id !== id);

    if (target) {
      store.notifications = store.notifications || [];
      store.notifications.unshift({
        id: uuidv4(),
        type: 'delete',
        title: 'Data RTJ Dihapus',
        message: `Data ${target.nama_customer || ''} (${target.no_polisi || ''}) telah dihapus dari sistem`,
        details: { id, nama_customer: target.nama_customer, no_polisi: target.no_polisi },
        created_by: 'System',
        created_at: new Date().toISOString(),
        read_by: []
      });
      if (store.notifications.length > 100) store.notifications.length = 100;
    }
    await saveStoreAsync(store);

    const wasDeleted = supaDeleted || (store.rtj.length < beforeCount) || Boolean(target);
    return wasDeleted;
  },

  async deleteAllRTJ() {
    const store = await ensureStoreLoaded(true);
    const deletedCount = store.rtj.length;
    store.rtj = [];
    store.history = [];
    await saveStoreAsync(store);

    if (supabase) {
      try {
        try {
          await supabase.from('rtj_status_history').delete().neq('id', '');
        } catch (e) {}
        await supabase.from('rtj').delete().neq('id', '');
      } catch (err) {
        console.warn('Supabase sync deleteAll failed:', err.message);
      }
    }

    return deletedCount;
  },

  async bulkDeleteRTJ(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return 0;

    let supaDeletedCount = 0;
    if (supabase) {
      try {
        try {
          await supabase.from('rtj_status_history').delete().in('rtj_id', ids);
        } catch (e) {}

        const { error: delErr, count } = await supabase.from('rtj').delete({ count: 'exact' }).in('id', ids);
        if (!delErr && count !== null) {
          supaDeletedCount = count;
        } else if (delErr) {
          console.warn('[bulkDeleteRTJ] Supabase delete error:', delErr.message);
        }
      } catch (err) {
        console.warn('Supabase sync bulkDelete failed:', err.message);
      }
    }

    const store = await ensureStoreLoaded(true);
    const idSet = new Set(ids);
    const beforeCount = store.rtj.length;
    store.rtj = store.rtj.filter(r => !idSet.has(r.id));
    store.history = store.history.filter(h => !idSet.has(h.rtj_id));

    store.notifications = store.notifications || [];
    store.notifications.unshift({
      id: uuidv4(),
      type: 'delete',
      title: 'Data RTJ Dihapus',
      message: `${ids.length} data RTJ telah dihapus secara massal dari sistem`,
      created_by: 'System',
      created_at: new Date().toISOString(),
      read_by: []
    });
    if (store.notifications.length > 100) store.notifications.length = 100;

    await saveStoreAsync(store);
    return Math.max(supaDeletedCount, beforeCount - store.rtj.length, ids.length);
  },

  async bulkCreateRTJ(recordsList, user) {
    let highestNo = 0;
    if (supabase) {
      try {
        const { data: maxRow } = await supabase.from('rtj').select('no_urut').order('no_urut', { ascending: false }).limit(1).maybeSingle();
        if (maxRow?.no_urut) highestNo = Number(maxRow.no_urut) || 0;
      } catch (e) {}
    }
    const store = await ensureStoreLoaded(true);
    if (store.rtj?.length > 0) {
      highestNo = Math.max(highestNo, ...store.rtj.map(r => r.no_urut || 0));
    }
    const createdItems = [];

    for (const item of recordsList) {
      highestNo += 1;
      const newId = uuidv4();
      const record = {
        id: newId,
        no_urut: item.no_urut || highestNo,
        kategori_q: item.kategori_q || 'Q1',
        tanggal_service: item.tanggal_service,
        no_wo: item.no_wo || `WO/${new Date().getFullYear()}/${String(highestNo).padStart(5, '0')}`,
        no_polisi: (item.no_polisi || '').toUpperCase().trim(),
        nama_customer: (item.nama_customer || '').trim(),
        no_hp: item.no_hp || '',
        model: item.model || item.unit || 'Toyota',
        service: item.service || '',
        sa: item.sa || 'Service Advisor',
        fo: item.fo || 'Front Officer',
        teknisi: item.teknisi || '-',
        cabang: item.cabang || 'BJM',
        km_service: Number(item.km_service) || 0,
        tanggal_rtj: item.tanggal_rtj || item.tanggal_service,
        batas_periode_rtj: item.batas_periode_rtj || null,
        tanggal_fu_1: item.tanggal_fu_1 || null,
        jam_fu_1: item.jam_fu_1 || null,
        tanggal_fu_2: item.tanggal_fu_2 || null,
        jam_fu_2: item.jam_fu_2 || null,
        status_rtj: item.status_rtj || 'Scheduled',
        detail_kendala: item.detail_kendala || '',
        keterangan: item.keterangan || '',
        score: item.score || null,
        rekomendasi: item.rekomendasi || null,
        hasil_idi: item.hasil_idi || '',
        improvement: item.improvement || '',
        recovery_steps: item.recovery_steps || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      store.rtj.unshift(record);
      store.history.push({
        id: uuidv4(),
        rtj_id: newId,
        status_lama: null,
        status_baru: record.status_rtj,
        keterangan: 'Diimpor dari file Excel',
        updated_by_id: user?.id || null,
        updated_by_name: user?.nama || 'System (Excel Import)',
        created_at: new Date().toISOString()
      });

      createdItems.push(record);
    }

    if (createdItems.length > 0) {
      store.notifications = store.notifications || [];
      const sampleNames = createdItems.slice(0, 3).map(c => `${c.nama_customer || 'Unit'} (${c.no_polisi || '-'})`).join(', ');
      store.notifications.unshift({
        id: uuidv4(),
        type: 'import',
        title: 'Import Data RTJ Berhasil',
        message: `${createdItems.length} unit data RTJ baru berhasil diimpor oleh ${user?.nama || 'System'}${sampleNames ? ` (Contoh: ${sampleNames}...)` : ''}`,
        details: {
          count: createdItems.length,
          sample: sampleNames
        },
        created_by: user?.nama || user?.username || 'System',
        created_at: new Date().toISOString(),
        read_by: user?.id ? [user.id] : []
      });
      if (store.notifications.length > 100) store.notifications.length = 100;
    }

    await saveStoreAsync(store);

    if (supabase) {
      try {
        const sanitizedItems = createdItems.map(item => sanitizeRTJForSupabase(item));
        const { error: supaErr } = await supabase.from('rtj').insert(sanitizedItems);
        if (supaErr) {
          console.warn('[bulkCreateRTJ] Supabase bulk insert warning:', supaErr.message, '- retrying without optional nullable fields');
          const stripped = sanitizedItems.map(item => {
            const copy = { ...item };
            delete copy.rekomendasi;
            delete copy.score;
            return copy;
          });
          const { error: retryErr } = await supabase.from('rtj').insert(stripped);
          if (retryErr) {
            console.error('[bulkCreateRTJ] Supabase retry insert failed:', retryErr.message);
          } else {
            console.log(`[bulkCreateRTJ] Successfully inserted ${stripped.length} records into Supabase`);
          }
        } else {
          console.log(`[bulkCreateRTJ] Successfully inserted ${sanitizedItems.length} records into Supabase`);
        }
      } catch (err) {
        console.warn('Supabase bulk insert failed:', err.message);
      }
    }

    return createdItems;
  },

  async getDashboardSummary({ sa, fo, status, periode_mulai, periode_selesai, cabang }) {
    let records = [];

    // Prioritaskan Supabase jika aktif
    if (supabase) {
      try {
        let query = supabase.from('rtj').select('*');
        if (sa && sa !== 'ALL') query = query.ilike('sa', sa);
        if (fo && fo !== 'ALL') query = query.ilike('fo', fo);
        if (status && status !== 'ALL') query = query.eq('status_rtj', status);
        if (periode_mulai) query = query.gte('tanggal_service', periode_mulai);
        if (periode_selesai) query = query.lte('tanggal_service', periode_selesai);
        query = query.order('tanggal_service', { ascending: false });
        const { data, error } = await query;
        if (!error && data) {
          records = data;
          console.log('[getDashboardSummary] Loaded', records.length, 'records from Supabase');
        } else {
          console.warn('[getDashboardSummary] Supabase error, fallback to local:', error?.message);
          const store = await ensureStoreLoaded();
          records = [...store.rtj];
        }
      } catch (err) {
        console.warn('[getDashboardSummary] Supabase exception, fallback to local:', err.message);
        const store = await ensureStoreLoaded();
        records = [...store.rtj];
      }
    } else {
      const store = await ensureStoreLoaded();
      records = [...store.rtj];
    }

    // Helper to identify branch
    const getBranch = (r) => {
      const explicit = String(r.cabang || '').toUpperCase().trim();
      if (['SP', 'BKT', 'TMS'].includes(explicit)) {
        return explicit;
      }
      const saUpper = String(r.sa || '').toUpperCase().trim();
      const srvUpper = String(r.service || '').toUpperCase();
      const ketUpper = String(r.keterangan || '').toUpperCase();
      const tipeUpper = String(r.tipe_pekerjaan || r.pekerjaan || '').toUpperCase();
      const comb = `${saUpper} ${srvUpper} ${ketUpper} ${tipeUpper}`;

      if (
        /\bSP\b/.test(saUpper) ||
        saUpper.startsWith('SP ') ||
        comb.includes('SERVICE POINT') ||
        comb.includes('BENUA ANYAR') ||
        comb.includes('BANUA ANYAR') ||
        comb.includes('KM2') || comb.includes('KM 2') || comb.includes('KM.2') ||
        comb.includes('PLH') || comb.includes('PELAIHARI') ||
        comb.includes('BATUBARA') || comb.includes('BTL') || comb.includes('BATULICIN') ||
        comb.includes('KTB') || comb.includes('KOTABARU') ||
        comb.includes('MRB') || comb.includes('MARABAHAN')
      ) return 'SP';

      if (/\bBKT\b/.test(saUpper) || comb.includes('BKT')) return 'BKT';
      if (comb.includes('TMS') || comb.includes('TOYOTA MOBILE SERVICE') || comb.includes('MOBILE SERVICE')) return 'TMS';
      return 'BJM';
    };

    if (sa && sa !== 'ALL') records = records.filter(r => r.sa && r.sa.toLowerCase() === sa.toLowerCase());
    if (fo && fo !== 'ALL') records = records.filter(r => r.fo && r.fo.toLowerCase() === fo.toLowerCase());
    if (status && status !== 'ALL') records = records.filter(r => r.status_rtj && r.status_rtj.toLowerCase() === status.toLowerCase());
    if (periode_mulai) records = records.filter(r => r.tanggal_service >= periode_mulai);
    if (periode_selesai) records = records.filter(r => r.tanggal_service <= periode_selesai);
    if (cabang && cabang !== 'ALL') {
      if (cabang === 'TMS') {
        records = records.filter(r => {
          const br = getBranch(r);
          return br === 'TMS' || br === 'BKT';
        });
      } else {
        records = records.filter(r => getBranch(r) === cabang);
      }
    }

    const total = records.length;
    const completed = records.filter(r => r.status_rtj === 'Completed').length;
    const scheduled = records.filter(r => r.status_rtj === 'Scheduled').length;
    const pending = records.filter(r => r.status_rtj === 'Pending').length;
    const rescheduled = records.filter(r => r.status_rtj === 'Rescheduled').length;

    const calcPct = (count) => total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;

    const qBreakdown = {
      Q1: { count: records.filter(r => r.kategori_q === 'Q1').length, desc: 'Reminder Service Berkala 1 Bulan / 1.000 KM' },
      Q2: { count: records.filter(r => r.kategori_q === 'Q2').length, desc: 'Reminder Service Berkala 6 Bulan / 10.000 KM' },
      Q3: { count: records.filter(r => r.kategori_q === 'Q3').length, desc: 'Follow-up Keluhan / Pekerjaan Lanjutan (Job Pending)' },
      Q4: { count: records.filter(r => r.kategori_q === 'Q4').length, desc: 'Reminder Service Berkala 12 Bulan / 20.000 KM +' },
      Q5: { count: records.filter(r => r.kategori_q === 'Q5').length, desc: 'Customer Inactive / Long Overdue Service Follow-up' },
      Q6: { count: records.filter(r => r.kategori_q === 'Q6').length, desc: 'Special Campaign / Booking Follow-up' }
    };

    // Calculate real dynamic group numbers (BJM, SP, BKT, TOTAL)
    const bjmRecords = records.filter(r => getBranch(r) === 'BJM');
    const spRecords = records.filter(r => getBranch(r) === 'SP');
    const bktRecords = records.filter(r => getBranch(r) === 'BKT');

    const computeGroupStats = (groupList) => {
      const gTotal = groupList.length;
      const gFU = gTotal; // All entries in list are scheduled/followed up
      const gCompleted = groupList.filter(r => r.status_rtj === 'Completed').length;
      const gRescheduled = groupList.filter(r => r.status_rtj === 'Rescheduled').length;
      const gPending = groupList.filter(r => r.status_rtj === 'Pending').length;
      const gScheduled = groupList.filter(r => r.status_rtj === 'Scheduled').length;

      // Contacted (Terhubung) = Completed + Rescheduled
      const gTerhubung = gCompleted + gRescheduled;
      // Tidak terhubung = Pending
      const gTidakTerhubung = gPending;
      // FIR (Puas) = Completed
      const gFIR = gCompleted;

      // Non-FIR Q1-Q6
      const qNeg = {
        Q1: groupList.filter(r => r.kategori_q === 'Q1' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
        Q2: groupList.filter(r => r.kategori_q === 'Q2' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
        Q3: groupList.filter(r => r.kategori_q === 'Q3' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
        Q4: groupList.filter(r => r.kategori_q === 'Q4' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
        Q5: groupList.filter(r => r.kategori_q === 'Q5' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
        Q6: groupList.filter(r => r.kategori_q === 'Q6' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending')).length,
      };

      const firRate = gTerhubung > 0 ? ((gFIR / gTerhubung) * 100).toFixed(0) + '%' : '100%';
      const scrRate = gFU > 0 ? ((gTerhubung / gFU) * 100).toFixed(0) + '%' : '100%';

      return {
        unitEntry: gTotal,
        unitFU: gFU,
        terhubung: gTerhubung,
        fir: gFIR,
        qNeg,
        tidakTerhubung: gTidakTerhubung,
        firRate,
        scrRate
      };
    };

    const bjmStat = computeGroupStats(bjmRecords);
    const spStat = computeGroupStats(spRecords);
    const bktStat = computeGroupStats(bktRecords);
    const totalStat = computeGroupStats(records);

    // Reasons breakdown for Total Tidak Terhubung
    const pendingList = records.filter(r => r.status_rtj === 'Pending' || r.status_rtj === 'Scheduled');
    const tdCount = pendingList.filter(r => {
      const s = `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase();
      return s.includes('tidak diangkat') || s.includes('td') || s.includes('sibuk') || (!s.includes('aktif') && !s.includes('valid'));
    }).length;
    const tvCount = pendingList.filter(r => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('valid')).length;
    const tnCount = pendingList.filter(r => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('nada')).length;
    const tCount = pendingList.filter(r => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('terpasang')).length;
    const ssCount = pendingList.filter(r => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('salah sambung')).length;
    const taCount = pendingList.filter(r => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('tidak aktif') || `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes('ta')).length;

    // Real dynamic Dashboard Object
    const dynamicDashboard = {
      target: {
        firRate: '98%',
        successCallRate: '100%'
      },
      aktual: {
        firRate: totalStat.firRate || '100%',
        successCallRate: totalStat.scrRate || '100%'
      },
      overview: {
        periodTitle: periode_mulai ? `${periode_mulai} s/d ${periode_selesai || 'Kini'}` : 'SEMUA DATA AKTIF',
        unitEntryTotal: totalStat.unitEntry,
        dataTidakTerFollowUp: scheduled,
        tidakTerkumpul: 0,
        twc: 0,
        wip: scheduled,
        others: 0,
        totalUnitFollowUp: totalStat.unitFU,
        totalTerhubung: totalStat.terhubung,
        totalTidakTerhubung: totalStat.tidakTerhubung,
        fir: totalStat.fir,
        nonFir: totalStat.qNeg.Q1 + totalStat.qNeg.Q2 + totalStat.qNeg.Q3 + totalStat.qNeg.Q4 + totalStat.qNeg.Q5 + totalStat.qNeg.Q6,
        nonFirBreakdown: {
          Q1: totalStat.qNeg.Q1,
          Q2: totalStat.qNeg.Q2,
          Q3: totalStat.qNeg.Q3,
          Q4: totalStat.qNeg.Q4,
          Q5: totalStat.qNeg.Q5,
          Q6: totalStat.qNeg.Q6
        },
        tidakTerhubungBreakdown: {
          tidakDiangkat: tdCount,
          tidakValid: tvCount,
          tidakAdaNada: tnCount,
          noTidakTerpasang: tCount,
          noSalahSambung: ssCount,
          noTidakAktif: taCount
        }
      },
      scrComposition: [
        {
          name: 'BANJARMASIN',
          firRate: bjmStat.firRate,
          komposisiScr: totalStat.unitEntry > 0 ? ((bjmStat.terhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%',
          komposisiNoScr: totalStat.unitEntry > 0 ? ((bjmStat.tidakTerhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%'
        },
        {
          name: 'SERVICE POINT',
          firRate: spStat.firRate,
          komposisiScr: totalStat.unitEntry > 0 ? ((spStat.terhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%',
          komposisiNoScr: totalStat.unitEntry > 0 ? ((spStat.tidakTerhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%'
        },
        {
          name: 'BKT 1, 2 & 3',
          firRate: bktStat.firRate,
          komposisiScr: totalStat.unitEntry > 0 ? ((bktStat.terhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%',
          komposisiNoScr: totalStat.unitEntry > 0 ? ((bktStat.tidakTerhubung / totalStat.unitEntry) * 100).toFixed(0) + '%' : '0%'
        }
      ],
      kpiTable: [
        { kpi: 'Total Unit Entry', bjm: bjmStat.unitEntry, sp: spStat.unitEntry, bkt: bktStat.unitEntry, total: totalStat.unitEntry },
        { kpi: 'Jumlah Unit Yang Harus di FU', bjm: bjmStat.unitFU, sp: spStat.unitFU, bkt: bktStat.unitFU, total: totalStat.unitFU },
        { kpi: 'Jumlah Unit Yang Berhasil di Hubungi', bjm: bjmStat.terhubung, sp: spStat.terhubung, bkt: bktStat.terhubung, total: totalStat.terhubung },
        { kpi: 'Jumlah Pelanggan Puas', bjm: bjmStat.fir, sp: spStat.fir, bkt: bktStat.fir, total: totalStat.fir },
        { kpi: 'Jawaban TIDAK Untuk Q1', bjm: bjmStat.qNeg.Q1, sp: spStat.qNeg.Q1, bkt: bktStat.qNeg.Q1, total: totalStat.qNeg.Q1, isNegative: true },
        { kpi: 'Jawaban TIDAK Untuk Q2', bjm: bjmStat.qNeg.Q2, sp: spStat.qNeg.Q2, bkt: bktStat.qNeg.Q2, total: totalStat.qNeg.Q2, isNegative: true },
        { kpi: 'Jawaban TIDAK Untuk Q3', bjm: bjmStat.qNeg.Q3, sp: spStat.qNeg.Q3, bkt: bktStat.qNeg.Q3, total: totalStat.qNeg.Q3, isNegative: true },
        { kpi: 'Jawaban TIDAK Untuk Q4', bjm: bjmStat.qNeg.Q4, sp: spStat.qNeg.Q4, bkt: bktStat.qNeg.Q4, total: totalStat.qNeg.Q4, isNegative: true },
        { kpi: 'Jawaban TIDAK Untuk Q5', bjm: bjmStat.qNeg.Q5, sp: spStat.qNeg.Q5, bkt: bktStat.qNeg.Q5, total: totalStat.qNeg.Q5, isNegative: true },
        { kpi: 'Jawaban TIDAK Untuk Q6', bjm: bjmStat.qNeg.Q6, sp: spStat.qNeg.Q6, bkt: bktStat.qNeg.Q6, total: totalStat.qNeg.Q6, isNegative: true },
        { kpi: 'TIDAK TERHUBUNG', bjm: bjmStat.tidakTerhubung, sp: spStat.tidakTerhubung, bkt: bktStat.tidakTerhubung, total: totalStat.tidakTerhubung },
        { kpi: 'FIR Rate', bjm: bjmStat.firRate, sp: spStat.firRate, bkt: bktStat.firRate, total: totalStat.firRate, isRate: true },
        { kpi: 'Success Call Rate', bjm: bjmStat.scrRate, sp: spStat.scrRate, bkt: bktStat.scrRate, total: totalStat.scrRate, isRate: true }
      ]
    };

    return {
      total,
      completed: { count: completed, percentage: calcPct(completed) },
      scheduled: { count: scheduled, percentage: calcPct(scheduled) },
      pending: { count: pending, percentage: calcPct(pending) },
      rescheduled: { count: rescheduled, percentage: calcPct(rescheduled) },
      qBreakdown,
      baselineDashboard: dynamicDashboard,
      latestRTJ: records.slice(0, 10),
      records: records.map(r => ({ ...r, cabang: getBranch(r) }))
    };
  },

  async getDashboardCharts({ sa, fo, periode_mulai, periode_selesai }) {
    let records = [];
    let allRtjForOptions = [];

    // Prioritaskan Supabase jika aktif
    if (supabase) {
      try {
        const { data: allData, error: allErr } = await supabase.from('rtj').select('*').order('tanggal_service', { ascending: false });
        if (!allErr && allData) {
          allRtjForOptions = allData;
          // Filter sesuai params
          records = allData.filter(r => {
            if (sa && sa !== 'ALL' && !(r.sa || '').toLowerCase().includes(sa.toLowerCase())) return false;
            if (fo && fo !== 'ALL' && !(r.fo || '').toLowerCase().includes(fo.toLowerCase())) return false;
            if (periode_mulai && r.tanggal_service < periode_mulai) return false;
            if (periode_selesai && r.tanggal_service > periode_selesai) return false;
            return true;
          });
          console.log('[getDashboardCharts] Loaded', allData.length, 'records from Supabase');
        } else {
          console.warn('[getDashboardCharts] Supabase error, fallback to local:', allErr?.message);
          const store = await ensureStoreLoaded();
          allRtjForOptions = [...store.rtj];
          records = allRtjForOptions.filter(r => {
            if (sa && sa !== 'ALL' && r.sa?.toLowerCase() !== sa.toLowerCase()) return false;
            if (fo && fo !== 'ALL' && r.fo?.toLowerCase() !== fo.toLowerCase()) return false;
            if (periode_mulai && r.tanggal_service < periode_mulai) return false;
            if (periode_selesai && r.tanggal_service > periode_selesai) return false;
            return true;
          });
        }
      } catch (err) {
        console.warn('[getDashboardCharts] Supabase exception, fallback to local:', err.message);
        const store = await ensureStoreLoaded();
        allRtjForOptions = [...store.rtj];
        records = allRtjForOptions.filter(r => {
          if (sa && sa !== 'ALL' && r.sa?.toLowerCase() !== sa.toLowerCase()) return false;
          if (fo && fo !== 'ALL' && r.fo?.toLowerCase() !== fo.toLowerCase()) return false;
          if (periode_mulai && r.tanggal_service < periode_mulai) return false;
          if (periode_selesai && r.tanggal_service > periode_selesai) return false;
          return true;
        });
      }
    } else {
      const store = await ensureStoreLoaded();
      allRtjForOptions = [...store.rtj];
      records = allRtjForOptions.filter(r => {
        if (sa && sa !== 'ALL' && r.sa?.toLowerCase() !== sa.toLowerCase()) return false;
        if (fo && fo !== 'ALL' && r.fo?.toLowerCase() !== fo.toLowerCase()) return false;
        if (periode_mulai && r.tanggal_service < periode_mulai) return false;
        if (periode_selesai && r.tanggal_service > periode_selesai) return false;
        return true;
      });
    }

    const statusCounts = {
      Completed: records.filter(r => r.status_rtj === 'Completed').length,
      Scheduled: records.filter(r => r.status_rtj === 'Scheduled').length,
      Pending: records.filter(r => r.status_rtj === 'Pending').length,
      Rescheduled: records.filter(r => r.status_rtj === 'Rescheduled').length,
    };

    const donutData = [
      { name: 'Completed', value: statusCounts.Completed, color: '#10B981' },
      { name: 'Scheduled', value: statusCounts.Scheduled, color: '#3B82F6' },
      { name: 'Pending', value: statusCounts.Pending, color: '#F59E0B' },
      { name: 'Rescheduled', value: statusCounts.Rescheduled, color: '#EF4444' },
    ];

    const saMap = {};
    for (const r of records) {
      const saName = r.sa || 'Unassigned';
      if (!saMap[saName]) {
        saMap[saName] = { sa: saName, Completed: 0, Scheduled: 0, Pending: 0, Rescheduled: 0, total: 0 };
      }
      if (saMap[saName][r.status_rtj] !== undefined) {
        saMap[saName][r.status_rtj] += 1;
      }
      saMap[saName].total += 1;
    }

    const saData = Object.values(saMap).sort((a, b) => b.total - a.total);

    const allSAs = [...new Set(allRtjForOptions.map(r => r.sa).filter(Boolean))].sort();
    const allFOs = [...new Set(allRtjForOptions.map(r => r.fo).filter(Boolean))].sort();

    // Helper to identify specific branch key
    const getBranchKey = (r) => {
      const saUpper = String(r.sa || '').toUpperCase();
      const srvUpper = String(r.service || '').toUpperCase();
      const ketUpper = String(r.keterangan || '').toUpperCase();
      const comb = `${saUpper} ${srvUpper} ${ketUpper}`;

      if (comb.includes('KM2') || comb.includes('KM 2') || comb.includes('KM.2')) return 'sp_km2';
      if (comb.includes('PLH') || comb.includes('PELAIHARI')) return 'sp_plh';
      if (comb.includes('BATUBARA') || comb.includes('BTL') || comb.includes('BATULICIN')) return 'sp_btl';
      if (comb.includes('KTB') || comb.includes('KOTABARU')) return 'sp_ktb';
      if (comb.includes('MRB') || comb.includes('MARABAHAN')) return 'sp_mrb';
      if (comb.includes('BKT 1') || comb.includes('BKT1')) return 'bkt_1';
      if (comb.includes('BKT 2') || comb.includes('BKT2')) return 'bkt_2';
      if (comb.includes('BKT 3') || comb.includes('BKT3')) return 'bkt_3';
      if (comb.includes('BKT 4') || comb.includes('BKT4')) return 'bkt_4';
      if (comb.includes('BKT 5') || comb.includes('BKT5')) return 'bkt_5';
      if (comb.includes('BKT 6') || comb.includes('BKT6')) return 'bkt_6';
      return 'bjm_saja';
    };

    const branchColumns = [
      { key: 'bjm_all', label: 'BJM ALL', isTotal: true },
      { key: 'bjm_saja', label: 'BJM SAJA' },
      { key: 'sp_km2', label: 'SP KM2' },
      { key: 'sp_plh', label: 'SP PLH' },
      { key: 'sp_btl', label: 'SP BTL' },
      { key: 'sp_ktb', label: 'SP KTB' },
      { key: 'sp_mrb', label: 'SP MRB' },
      { key: 'bkt_1', label: 'BKT 1' },
      { key: 'bkt_2', label: 'BKT 2' },
      { key: 'bkt_3', label: 'BKT 3' },
      { key: 'bkt_4', label: 'BKT 4' },
      { key: 'bkt_5', label: 'BKT 5' },
      { key: 'bkt_6', label: 'BKT 6' }
    ];

    // Compute dynamic row values across all branch columns from real data
    const computeRow = (filterFn) => {
      const values = { bjm_all: 0, bjm_saja: 0, sp_km2: 0, sp_plh: 0, sp_btl: 0, sp_ktb: 0, sp_mrb: 0, bkt_1: 0, bkt_2: 0, bkt_3: 0, bkt_4: 0, bkt_5: 0, bkt_6: 0 };

      for (const r of records) {
        if (filterFn(r)) {
          const key = getBranchKey(r);
          values[key] = (values[key] || 0) + 1;
          values.bjm_all += 1;
        }
      }
      return values;
    };

    const isPendingOrUnreached = (r) => r.status_rtj === 'Pending' || r.status_rtj === 'Scheduled';
    const hasText = (r, keyword) => `${r.detail_kendala || ''} ${r.keterangan || ''}`.toLowerCase().includes(keyword);

    const dynamicMatrixRows = [
      {
        id: 'unit_entry',
        label: 'UNIT ENTRY',
        type: 'blue_primary',
        values: computeRow(() => true)
      },
      {
        id: 'unit_follow_up',
        label: 'Unit Follow Up',
        type: 'soft_blue',
        values: computeRow(() => true)
      },
      {
        id: 'unit_sudah_call',
        label: 'Unit sudah di CALL',
        type: 'soft_blue',
        values: computeRow(r => r.status_rtj === 'Completed' || r.status_rtj === 'Pending' || r.status_rtj === 'Rescheduled')
      },
      {
        id: 'unit_belum_call',
        label: 'Unit belum di CALL',
        type: 'soft_red',
        values: computeRow(r => r.status_rtj === 'Scheduled')
      },
      {
        id: 'fir',
        label: 'FIR',
        type: 'neutral',
        values: computeRow(r => r.status_rtj === 'Completed')
      },
      {
        id: 'non_fir_q1',
        label: 'NON-FIR ( Q1 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q1' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'non_fir_q2',
        label: 'NON-FIR ( Q2 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q2' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'non_fir_q3',
        label: 'NON-FIR ( Q3 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q3' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'non_fir_q4',
        label: 'NON-FIR ( Q4 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q4' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'non_fir_q5',
        label: 'NON-FIR ( Q5 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q5' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'non_fir_q6',
        label: 'NON-FIR ( Q6 )',
        type: 'red_danger',
        values: computeRow(r => r.kategori_q === 'Q6' && (r.status_rtj === 'Rescheduled' || r.status_rtj === 'Pending'))
      },
      {
        id: 'td',
        label: 'Tidak diangkat(TD)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && (hasText(r, 'tidak diangkat') || hasText(r, 'td') || hasText(r, 'sibuk') || (!hasText(r, 'aktif') && !hasText(r, 'valid'))))
      },
      {
        id: 'tv',
        label: 'Tidak valid(TV)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && hasText(r, 'valid'))
      },
      {
        id: 'tn',
        label: 'Tidak ada nada(TN)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && hasText(r, 'nada'))
      },
      {
        id: 't',
        label: 'No tidak terpasang(T)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && hasText(r, 'terpasang'))
      },
      {
        id: 'ss',
        label: 'No salah sambung(SS)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && hasText(r, 'salah sambung'))
      },
      {
        id: 'ta',
        label: 'No tidak aktif(TA)',
        type: 'yellow_warning',
        values: computeRow(r => isPendingOrUnreached(r) && (hasText(r, 'tidak aktif') || hasText(r, 'ta')))
      }
    ];

    // Extract dynamic distinct months from actual database records
    const monthSet = new Set();
    allRtjForOptions.forEach(r => {
      if (r.tanggal_service && typeof r.tanggal_service === 'string') {
        const parts = r.tanggal_service.split('-');
        if (parts.length >= 2) {
          monthSet.add(`${parts[0]}-${parts[1]}`);
        }
      }
    });

    const monthNames = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    const availableMonths = Array.from(monthSet).sort().reverse().map(ym => {
      const [y, m] = ym.split('-');
      const mIdx = parseInt(m, 10) - 1;
      const mName = monthNames[mIdx] || m;
      const lastDay = new Date(parseInt(y, 10), parseInt(m, 10), 0).getDate();
      return {
        key: ym,
        label: `${mName} ${y}`,
        startDate: `${ym}-01`,
        endDate: `${ym}-${String(lastDay).padStart(2, '0')}`
      };
    });

    const foMap = {};
    for (const r of records) {
      const foName = r.fo || 'Unassigned';
      if (!foMap[foName]) {
        foMap[foName] = { fo: foName, diangkat: 0, tidak_diangkat: 0, completed: 0, total: 0 };
      }
      if (r.status_rtj === 'Completed' || r.status_rtj === 'Rescheduled') {
        foMap[foName].diangkat += 1;
        if (r.status_rtj === 'Completed') foMap[foName].completed += 1;
      } else {
        foMap[foName].tidak_diangkat += 1;
      }
      foMap[foName].total += 1;
    }
    const foData = Object.values(foMap).map(f => ({
      ...f,
      rate: f.total > 0 ? ((f.diangkat / f.total) * 100).toFixed(0) + '%' : '0%'
    })).sort((a, b) => b.total - a.total);

    const completedTotal = records.filter(r => r.status_rtj === 'Completed').length;
    const contactedTotal = records.filter(r => r.status_rtj === 'Completed' || r.status_rtj === 'Rescheduled').length;

    const dealerQuestions = {
      q1_masuk: records.length,
      q2_fu: records.length,
      q3_call: contactedTotal,
      q4_fir: completedTotal,
      q5_psfu: 5,
      q6_perlu_fu: 0
    };

    const psfuStats = {
      jumlah_psfu: 5,
      perlu_follow_up: 0,
      percentage_pengisian: '0%',
      fir_ratio: '0%'
    };

    const surveyQuestions = {
      kualitas_servis: { puas: 0, tidak_puas: 0 },
      ketepatan_janji: { ya: 0, tidak: 0 },
      lama_waktu: { puas: 0, tidak_puas: 0 }
    };

    return {
      donutData,
      saData,
      foData,
      dealerQuestions,
      psfuStats,
      surveyQuestions,
      branchColumns,
      branchMatrixRows: dynamicMatrixRows,
      filterOptions: {
        saList: allSAs,
        foList: allFOs,
        availableMonths,
        kategoriList: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'],
        statusList: ['Scheduled', 'Completed', 'Pending', 'Rescheduled']
      }
    };
  },

  async getNotifications({ user, limit = 40 } = {}) {
    const store = await ensureStoreLoaded();
    const notifs = [...(store.notifications || [])]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, Number(limit));

    const userId = user?.id || user?.username;
    const unreadCount = (store.notifications || []).filter(n => {
      if (!userId) return true;
      return !(n.read_by || []).includes(userId);
    }).length;

    return {
      notifications: notifs.map(n => ({
        ...n,
        is_read: userId ? (n.read_by || []).includes(userId) : false
      })),
      unread_count: unreadCount,
      total: (store.notifications || []).length
    };
  },

  async markNotificationAsRead({ id, all = false, user } = {}) {
    const store = await ensureStoreLoaded(true);
    const userId = user?.id || user?.username;
    if (!userId) return false;

    store.notifications = store.notifications || [];
    if (all) {
      store.notifications.forEach(n => {
        n.read_by = n.read_by || [];
        if (!n.read_by.includes(userId)) {
          n.read_by.push(userId);
        }
      });
    } else if (id) {
      const target = store.notifications.find(n => n.id === id);
      if (target) {
        target.read_by = target.read_by || [];
        if (!target.read_by.includes(userId)) {
          target.read_by.push(userId);
        }
      }
    }
    await saveStoreAsync(store);
    return true;
  }
};

