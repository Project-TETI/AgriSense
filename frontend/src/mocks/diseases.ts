import type { Disease } from '@/types/disease';

const PLANT_TOMATO = {
  id: 'plant-tomato-001',
  name: 'tomato',
  display_name: 'Tomat',
  description: 'Tanaman tomat (Solanum lycopersicum)',
  created_at: '2026-01-01T00:00:00Z',
};

/** 9 penyakit sesuai jumlah data nyata di backend. */
export const mockDiseases: Disease[] = [
  {
    id: 'disease-001',
    plant_id: PLANT_TOMATO.id,
    class_name: 'early_blight',
    display_name: 'Bercak Daun Awal (Early Blight)',
    cause: 'Jamur Alternaria solani yang berkembang di lingkungan lembap.',
    description:
      'Muncul bercak kecil keabusan dengan tepian cokelat tua pada helai daun tua tanaman tomat.',
    symptoms: 'Bercak cokelat berlingkar konsentris pada daun tua, daun menguning dan rontok.',
    recommendation:
      'Buang daun yang terinfeksi.\nSemprot fungisida berbahan aktif mankozeb.\nJaga jarak tanam agar sirkulasi udara baik.\nHindari penyiraman dari atas daun.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-002',
    plant_id: PLANT_TOMATO.id,
    class_name: 'late_blight',
    display_name: 'Hawar Daun Lambat (Late Blight)',
    cause: 'Oomycete Phytophthora infestans yang menyebar lewat air dan angin.',
    description:
      'Bercak basah kehitaman cepat meluas di cuaca lembap menyebabkan pembusukan daun secara agresif.',
    symptoms: 'Bercak basah berwarna gelap pada daun dan batang, buah membusuk.',
    recommendation:
      'Gunakan varietas tahan.\nSemprot fungisida secara preventif.\nBuang dan musnahkan tanaman yang terinfeksi berat.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-003',
    plant_id: PLANT_TOMATO.id,
    class_name: 'leaf_mold',
    display_name: 'Jamur Daun (Leaf Mold)',
    cause: 'Jamur Passalora fulva (Cladosporium fulvum).',
    description:
      'Bercak kuning pucat di bagian atas disertai lapisan spora beludru pada sisi bawah daun.',
    symptoms: 'Bercak kuning di permukaan atas daun, lapisan beludru di bawah daun.',
    recommendation:
      'Perbaiki ventilasi greenhouse.\nKurangi kelembapan.\nSemprot fungisida yang sesuai.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-004',
    plant_id: PLANT_TOMATO.id,
    class_name: 'septoria_leaf_spot',
    display_name: 'Bercak Daun Septoria',
    cause: 'Jamur Septoria lycopersici.',
    description:
      'Bercak kecil bulat dengan pusat abu-abu dan tepi gelap muncul pada daun bawah.',
    symptoms: 'Bercak kecil bertepi gelap pada daun bawah, daun menguning dan gugur.',
    recommendation:
      'Buang daun terinfeksi segera.\nRotasi tanaman minimal 2 tahun.\nSemprot fungisida berbahan aktif klorotalonil.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-005',
    plant_id: PLANT_TOMATO.id,
    class_name: 'target_spot',
    display_name: 'Bercak Target (Target Spot)',
    cause: 'Jamur Corynespora cassiicola.',
    description:
      'Bercak cokelat dengan lingkaran konsentris target sasaran menyebar pada daun bagian bawah.',
    symptoms: 'Bercak bulat konsentris menyerupai target pada daun, buah, dan batang.',
    recommendation:
      'Pangkas daun bawah yang rimbun.\nSemprot fungisida secara berkala.\nPastikan drainase lahan baik.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-006',
    plant_id: PLANT_TOMATO.id,
    class_name: 'bacterial_spot',
    display_name: 'Bercak Bakteri (Bacterial Spot)',
    cause: 'Bakteri Xanthomonas campestris pv. vesicatoria.',
    description:
      'Titik-titik hitam basah dikelilingi cincin halo kuning tampak merata di permukaan helai daun.',
    symptoms: 'Bercak kecil berair pada daun yang berubah cokelat, buah berbintik.',
    recommendation:
      'Gunakan benih bebas patogen.\nSemprot tembaga hidroksida.\nHindari penyiraman di atas tanaman.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-007',
    plant_id: PLANT_TOMATO.id,
    class_name: 'mosaic_virus',
    display_name: 'Virus Mosaik (Mosaic Virus)',
    cause: 'Tobacco Mosaic Virus (TMV) yang menular lewat sentuhan.',
    description:
      'Corak belang hijau muda dan gelap yang acak disertai tekstur daun melepuh berkerut tidak rata.',
    symptoms: 'Pola mosaik pada daun, daun mengkerut dan pertumbuhan terhambat.',
    recommendation:
      'Cabut dan musnahkan tanaman terinfeksi.\nCuci tangan sebelum menyentuh tanaman lain.\nGunakan varietas tahan virus.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-008',
    plant_id: PLANT_TOMATO.id,
    class_name: 'yellow_leaf_curl_virus',
    display_name: 'Virus Kuning Keriting (Yellow Leaf Curl)',
    cause: 'Tomato Yellow Leaf Curl Virus (TYLCV) ditularkan oleh kutu kebul.',
    description:
      'Pucuk daun menggulung tajam dan melengkung kaku ke atas menyebabkan bibit tomat kerdil.',
    symptoms: 'Daun menguning, menggulung ke atas, tanaman kerdil.',
    recommendation:
      'Kendalikan kutu kebul dengan perangkap kuning.\nGunakan mulsa reflektif.\nTanam varietas tahan TYLCV.',
    plant: PLANT_TOMATO,
  },
  {
    id: 'disease-009',
    plant_id: PLANT_TOMATO.id,
    class_name: 'twospotted_spider_mite',
    display_name: 'Tungau Laba-laba (Spider Mite)',
    cause: 'Tungau Tetranychus urticae yang berkembang di cuaca kering dan panas.',
    description:
      'Bintik putih kekuningan acak di permukaan atas diringi serat jaring halus pada bawah helai.',
    symptoms: 'Bintik putih pada daun, jaring halus di bawah daun, daun mengering.',
    recommendation:
      'Semprot air bertekanan pada bagian bawah daun.\nGunakan akarisida jika populasi tinggi.\nTingkatkan kelembapan di sekitar tanaman.',
    plant: PLANT_TOMATO,
  },
];
