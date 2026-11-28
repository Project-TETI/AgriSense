/** Saklar fitur. Matikan UI yang belum punya sumber data dari backend. */
export const features = {
  /** Lonceng notifikasi: belum ada endpoint. */
  notifications: false,
  /** Kartu cuaca/kondisi lahan: belum ada endpoint. */
  weatherCard: false,
} as const;
